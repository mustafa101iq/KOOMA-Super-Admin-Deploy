import {useQueryClient} from '@tanstack/react-query';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {platformService} from '../api/platform.service';
import {PlatformApiError} from '../api/apiClient';
import {allowNavigation} from '../../shared/hooks/unsavedChanges';
import {type Session,sessionExpiredEvent} from './session';
export function useSessionController(){
  const queryClient=useQueryClient();
  const [session,setSession]=useState<Session|null>(null);
  const [authMessage,setAuthMessage]=useState('');
  const sessionEpoch=useRef(0);
  const clearSession=useCallback(()=>{sessionEpoch.current++;setSession(null);void queryClient.cancelQueries();queryClient.clear();},[queryClient]);
  async function handleLogin(identifier:string,password:string) {
    clearSession();
    const loginEpoch=sessionEpoch.current;
    setAuthMessage('');
    let verifyingSession = false;
    try {
      const result = await platformService.login(identifier,password);
      if (!result.access_token || !result.user) throw new Error('عقد POST /auth/login غير مطابق: access_token أوuser مفقود.');
      // Verify the issued JWT and ensure the account is still enabled.
      verifyingSession = true;
      const me = await platformService.me(result.access_token);
      if (!me?.user || typeof me.user.active !== 'boolean') throw new PlatformApiError(200,'invalid_response','عقد GET /auth/me غير مطابق: user.active مفقود أوغير صالح.');
      if (!me.user?.active) throw new Error('حساب الإدارة غير نشط.');
      if(loginEpoch!==sessionEpoch.current)return;
      setSession({...result,user:me.user,scope:crypto.randomUUID(),expiresAt:Date.now()+Math.max(0,result.expires_in)*1000});
    } catch (error) {
      if (error instanceof TypeError) throw new Error('تعذر الوصول إلى API. تأكدي من الرابط والاتصال وإعدادات CORS لدى التيم.');
      if (error instanceof PlatformApiError && error.status===401) throw new Error(verifyingSession ? 'نجح طلب الدخول لكن GET /auth/me رفض تأكيد الجلسة (HTTP 401). راجعي توجيه المسارين إلى Backend نفسه.' : 'بيانات الدخول غير صحيحة أو الحساب غير مخوّل (POST /auth/login، HTTP 401).');
      throw error;
    }
  }

  const signOut=async()=>{
    if(!allowNavigation())return;
    const previous=session;clearSession();
    if(previous)try{await platformService.logout(previous.access_token,previous.refresh_token);}catch{/* cleared locally */}
  };
  useEffect(()=>{
    if(!session)return;
    const expire=()=>{clearSession();setAuthMessage('انتهت الجلسة؛ سجّلي الدخول مجدداً.');};
    const remaining=session.expiresAt-Date.now();
    if(remaining<=0){expire();return;}
    const timer=window.setTimeout(expire,remaining);
    return()=>window.clearTimeout(timer);
  },[session,clearSession]);
  useEffect(()=>{
    const expire=(event:Event)=>{
      const token=(event as Event & {accessToken?:string}).accessToken;
      if(token&&token!==session?.access_token)return;
      clearSession();setAuthMessage('انتهت الجلسة؛ سجّلي الدخول مجدداً.');
    };
    window.addEventListener(sessionExpiredEvent,expire);
    return()=>window.removeEventListener(sessionExpiredEvent,expire);
  },[clearSession,session]);
  return {session,authMessage,handleLogin,signOut,clearSession};
}
type Auth=ReturnType<typeof useSessionController>;
const AuthContext=createContext<Auth|null>(null);
export function AuthProvider({children}:{children:ReactNode}){
 const auth=useSessionController();return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}
export function useAuth(){const auth=useContext(AuthContext);if(!auth)throw new Error('AuthProvider missing');return auth;}
