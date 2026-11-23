import {useQueryClient} from '@tanstack/react-query';
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {platformService} from '../api/platform.service';
import {PlatformApiError,setAuthRefresher} from '../api/apiClient';
import {allowNavigation} from '../../shared/hooks/unsavedChanges';
import {type Session,sessionExpiredEvent} from './session';
import {clearRefreshToken,loadRefreshToken,REFRESH_KEY,saveRefreshToken} from './tokenStore';
import {browserLocks,createRefreshCoordinator,type RefreshedTokens} from './refreshCoordinator';

const EXPIRED_MESSAGE='انتهت الجلسة؛ سجّل الدخول مجدداً.';
/** Refresh this long before the access token expires. */
const REFRESH_LEAD_MS=60_000;

export function useSessionController(){
  const queryClient=useQueryClient();
  const [session,setSession]=useState<Session|null>(null);
  const [authMessage,setAuthMessage]=useState('');
  // While a stored refresh token is being exchanged on load, the login page must not flash.
  const [restoring,setRestoring]=useState(()=>loadRefreshToken()!==null);
  const sessionEpoch=useRef(0);
  const sessionRef=useRef<Session|null>(null);
  const rememberRef=useRef(loadRefreshToken()?.remember??false);
  useEffect(()=>{sessionRef.current=session;},[session]);

  const coordinator=useMemo(()=>createRefreshCoordinator({
    readToken:()=>loadRefreshToken()?.token??null,
    writeToken:token=>saveRefreshToken(token,rememberRef.current),
    refresh:token=>platformService.refresh(token),
    locks:browserLocks(),
  }),[]);

  const clearSession=useCallback(()=>{sessionEpoch.current++;sessionRef.current=null;setSession(null);void queryClient.cancelQueries();queryClient.clear();},[queryClient]);
  /** Ends the session everywhere it lives: memory, stored refresh token, and (best effort) the server. */
  const endSession=useCallback((message:string)=>{
    const previous=sessionRef.current;
    clearRefreshToken();clearSession();setAuthMessage(message);
    if(previous)void platformService.logout(previous.access_token,previous.refresh_token).catch(()=>{/* already invalid */});
  },[clearSession]);

  const applyTokens=useCallback((tokens:RefreshedTokens)=>{
    setSession(prev=>{
      if(!prev)return prev;
      // Same scope: refreshing must not remount the app or drop the query cache.
      const next={...prev,access_token:tokens.access_token,refresh_token:tokens.refresh_token,expires_in:tokens.expires_in,expiresAt:Date.now()+Math.max(0,tokens.expires_in)*1000};
      sessionRef.current=next;return next;
    });
  },[]);

  /** Refresh once (shared by the timer, 401 retries and other tabs). Returns the new access token or null. */
  const refreshNow=useCallback(async():Promise<string|null>=>{
    const epoch=sessionEpoch.current;
    try{
      const tokens=await coordinator.refresh(sessionRef.current?.refresh_token??null);
      if(epoch!==sessionEpoch.current)return null;
      applyTokens(tokens);return tokens.access_token;
    }catch{
      if(epoch===sessionEpoch.current&&sessionRef.current)endSession(EXPIRED_MESSAGE);
      return null;
    }
  },[coordinator,applyTokens,endSession]);

  // apiClient: on 401 → one refresh + one retry.
  useEffect(()=>{
    setAuthRefresher(async stale=>{
      const current=sessionRef.current;
      if(!current)return null;
      // Another call already refreshed: just retry with the newer token.
      if(current.access_token!==stale&&!coordinator.pending)return current.access_token;
      return refreshNow();
    });
    return()=>setAuthRefresher(null);
  },[coordinator,refreshNow]);

  // Restore a stored session on load: refresh → /auth/me → must be active.
  useEffect(()=>{
    const stored=loadRefreshToken();
    if(!stored){setRestoring(false);return;}
    rememberRef.current=stored.remember;
    const epoch=sessionEpoch.current;let cancelled=false;
    (async()=>{
      try{
        const tokens=await coordinator.refresh(stored.token);
        const me=await platformService.me(tokens.access_token);
        if(!me?.user||me.user.active!==true)throw new Error('inactive');
        if(cancelled||epoch!==sessionEpoch.current)return;
        const next:Session={access_token:tokens.access_token,refresh_token:tokens.refresh_token,token_type:'Bearer',expires_in:tokens.expires_in,user:me.user,scope:crypto.randomUUID(),expiresAt:Date.now()+Math.max(0,tokens.expires_in)*1000};
        sessionRef.current=next;setSession(next);
      }catch{
        if(!cancelled)clearRefreshToken();
      }finally{ if(!cancelled)setRestoring(false); }
    })();
    return()=>{cancelled=true;};
  },[coordinator]);

  async function handleLogin(identifier:string,password:string,remember=false) {
    clearSession();
    const loginEpoch=sessionEpoch.current;
    setAuthMessage('');
    let verifyingSession = false;
    try {
      const result = await platformService.login(identifier,password,remember);
      if (!result.access_token || !result.user) throw new Error('عقد POST /auth/login غير مطابق: access_token أوuser مفقود.');
      // Verify the issued JWT and ensure the account is still enabled.
      verifyingSession = true;
      const me = await platformService.me(result.access_token);
      if (!me?.user || typeof me.user.active !== 'boolean') throw new PlatformApiError(200,'invalid_response','عقد GET /auth/me غير مطابق: user.active مفقود أوغير صالح.');
      if (!me.user?.active) throw new Error('حساب الإدارة غير نشط.');
      if(loginEpoch!==sessionEpoch.current)return;
      rememberRef.current=remember;
      if(result.refresh_token)saveRefreshToken(result.refresh_token,remember);
      const next={...result,user:me.user,scope:crypto.randomUUID(),expiresAt:Date.now()+Math.max(0,result.expires_in)*1000};
      sessionRef.current=next;setSession(next);
    } catch (error) {
      if (error instanceof TypeError) throw new Error('تعذر الوصول إلى API. تأكد من الرابط والاتصال وإعدادات CORS لدى التيم.');
      if (error instanceof PlatformApiError && error.status===401) throw new Error(verifyingSession ? 'نجح طلب الدخول لكن GET /auth/me رفض تأكيد الجلسة (HTTP 401). راجع توجيه المسارين إلى Backend نفسه.' : 'بيانات الدخول غير صحيحة أو الحساب غير مخوّل (POST /auth/login، HTTP 401).');
      throw error;
    }
  }

  const signOut=async()=>{
    if(!allowNavigation())return;
    const previous=session;clearRefreshToken();clearSession();
    if(previous)try{await platformService.logout(previous.access_token,previous.refresh_token);}catch{/* cleared locally */}
  };

  // Scheduled refresh shortly before the access token expires (replaces the old hard logout timer).
  useEffect(()=>{
    if(!session)return;
    const delay=Math.max(5_000,session.expiresAt-Date.now()-REFRESH_LEAD_MS);
    const timer=window.setTimeout(()=>{void refreshNow();},delay);
    return()=>window.clearTimeout(timer);
  },[session,refreshNow]);

  // A 401 that survived the refresh-and-retry ends the session (old behaviour and message kept).
  useEffect(()=>{
    const expire=(event:Event)=>{
      const token=(event as Event & {accessToken?:string}).accessToken;
      if(token&&token!==sessionRef.current?.access_token)return;
      if(coordinator.pending)return;
      endSession(EXPIRED_MESSAGE);
    };
    window.addEventListener(sessionExpiredEvent,expire);
    return()=>window.removeEventListener(sessionExpiredEvent,expire);
  },[coordinator,endSession]);

  // Logout in another tab (remembered session) clears the shared refresh token: follow it here.
  useEffect(()=>{
    const onStorage=(e:StorageEvent)=>{ if(e.key===REFRESH_KEY&&e.newValue===null&&rememberRef.current&&sessionRef.current){clearSession();setAuthMessage('تم تسجيل الخروج من تبويب آخر.');} };
    window.addEventListener('storage',onStorage);
    return()=>window.removeEventListener('storage',onStorage);
  },[clearSession]);

  return {session,restoring,authMessage,handleLogin,signOut,clearSession};
}
type Auth=ReturnType<typeof useSessionController>;
const AuthContext=createContext<Auth|null>(null);
export function AuthProvider({children}:{children:ReactNode}){
 const auth=useSessionController();return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}
export function useAuth(){const auth=useContext(AuthContext);if(!auth)throw new Error('AuthProvider missing');return auth;}
