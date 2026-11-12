import type {Page} from '../../../mocks/data';
export interface PlatformNotice {id:string;title:string;body:string;created_at:string;read_at:string|null;target?:Page;}
/** Adapter contract only; no endpoint is invented. Supply only after backend approval. */
export interface PlatformNotificationsAdapter {list:()=>Promise<{items:PlatformNotice[];unread_count:number}>;markRead:(id:string)=>Promise<void>;}
