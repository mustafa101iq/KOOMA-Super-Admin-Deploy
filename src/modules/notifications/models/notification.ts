import type {Page} from '../../../mocks/data';
export interface PlatformNotice {id:string;title:string;body:string;created_at:string;read_at:string|null;target?:Page;}
/** Adapter over the Platform notifications API (GET /notifications, GET /notifications/summary,
 * PATCH /notifications/{id}/read, POST /notifications/read-all). unread_count is null when unknown. */
export interface PlatformNotificationsAdapter {
  list:()=>Promise<{items:PlatformNotice[];unread_count:number|null}>;
  markRead:(id:string)=>Promise<void>;
  markAllRead?:()=>Promise<void>;
}
