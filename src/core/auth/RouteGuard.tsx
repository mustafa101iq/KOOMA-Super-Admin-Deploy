import type {ReactNode} from 'react';
import type {PlatformUser} from '../api/platform.types';
import {canAccessRoute} from './permissions';

/** Client-side UI guard only: the API must independently authorize every action. */
export function RouteGuard({user,page,children}:{user:PlatformUser;page:string;children:ReactNode}) {
  if(!canAccessRoute(user,page))return <section role="alert" className="kooma-api-loading">هذا الحساب ما عنده صلاحية عرض هذا القسم.</section>;
  return <>{children}</>;
}
