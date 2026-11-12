import type {Session} from '../auth/session';
// A fresh scope per login prevents even the same account from reusing a previous session's cache.
export const queryKeys={
 user:(s:Session)=>['platform',s.user.id,s.scope] as const,
 companies:(s:Session)=>[...queryKeys.user(s),'companies'] as const,
 dashboard:(s:Session)=>[...queryKeys.user(s),'dashboard'] as const,
 plans:(s:Session)=>[...queryKeys.user(s),'plans'] as const,
};
