import type {Session} from '../core/auth/session';
import {useAdminController} from './controllers/useAdminController';
import {AdminLayout} from './layout/AdminLayout';
export function AdminApplication(props:{session:Session;signOut:()=>Promise<void>}){
 const state=useAdminController(props);return <AdminLayout state={state}/>;
}
