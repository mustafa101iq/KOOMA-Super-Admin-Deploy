export type {PlatformNotice,PlatformNotificationsAdapter} from '../models/notification';
import type {PlatformNotificationsAdapter} from '../models/notification';
import {useNotificationsCenterController} from '../controllers/useNotificationsCenterController';
import {CheckCheck, RefreshCcw, X} from 'lucide-react';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {Count, DateText} from '../../../shared/format/index';

import type {Page} from '../../../mocks/data';
export function NotificationsCenter({onClose,onNavigate,adapter}:{onClose:()=>void;onNavigate:(page:Page)=>void;adapter?:PlatformNotificationsAdapter}){
 const {items,unread,loading,busy,error,actionError,load,read,readAll}=useNotificationsCenterController({onClose,onNavigate,adapter});
 return <section className="notifications-popover v82-notifications-popover kf-notifications" role="region" aria-label="مركز إشعارات إدارة المنصة" dir="rtl">
  <div className="kf-notifications-head"><strong>مركز إشعارات إدارة المنصة</strong><button type="button" className="icon-btn" aria-label="إغلاق الإشعارات" onClick={onClose}><X size={16}/></button></div>
  {!adapter?<><p role="status">Frontend Implemented / Backend Pending</p><p>لم يُربط مصدر إشعارات لهذه الواجهة.</p></>:<>
   {error?<ServiceState error={error} onRetry={()=>void load()} busy={loading}/>:<div className="kf-notifications-bar">
    <span>غير المقروءة: {unread===null?'غير متاح':<b><Count value={unread}/></b>}</span>
    <span className="kf-notifications-actions">
     <button type="button" className="btn light small" disabled={loading||!!busy} onClick={()=>void load()}><RefreshCcw size={14} aria-hidden="true"/> تحديث</button>
     {adapter.markAllRead&&!!unread&&<button type="button" className="btn light small" disabled={loading||!!busy} onClick={()=>void readAll()}><CheckCheck size={14} aria-hidden="true"/> {busy==='all'?'جارٍ...':'قراءة الكل'}</button>}
    </span>
   </div>}
   {loading&&<p role="status">جارٍ التحميل...</p>}
   {actionError&&<p role="alert" className="kooma-live-error">{actionError}</p>}
   {!loading&&!error&&!items.length&&<p>لا توجد إشعارات حالياً.</p>}
   <div className="kf-notifications-list">{items.map(item=><article key={item.id} className={item.read_at?'is-read':'is-unread'}>
    <strong>{item.title}</strong>{item.body&&<p>{item.body}</p>}
    <div className="kf-notifications-meta"><DateText value={item.created_at} withTime/>
     {!item.read_at&&<button type="button" disabled={!!busy} className="text-link" onClick={()=>void read(item)}>{busy===item.id?'جارٍ...':'تحديد كمقروء'}</button>}
     {item.target&&<button type="button" className="text-link" onClick={()=>{onNavigate(item.target!);onClose();}}>فتح الصفحة المرتبطة</button>}
    </div>
   </article>)}</div>
  </>}
 </section>;
}
