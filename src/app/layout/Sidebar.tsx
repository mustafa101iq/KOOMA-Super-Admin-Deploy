import {LogOut,Network,Users,X} from 'lucide-react';

import {canAccessRoute} from '../../core/auth/permissions';

import type {AdminController} from '../controllers/useAdminController';
import {nav} from '../routes/navigation';
export function Sidebar({state}:{state:AdminController}){
 const {session,signOut,page,sidebarOpen,setSidebarOpen,visit}=state;
 return <aside id="kooma-sidebar" className={`sidebar ${sidebarOpen?'open':''}`}><div className="brand kooma-brand-v6"><div className="brand-mark"><Network size={23}/></div><div className="kooma-brand-copy"><div className="brand-name">KOOMA <span>ISP OS</span></div><small>منصة إدارة مزودي خدمة الإنترنت</small></div><button className="mobile-close icon-btn" onClick={()=>setSidebarOpen(false)} aria-label="إغلاق القائمة"><X size={18}/></button></div>
      <div className="sidebar-section"><div className="kooma-sidebar-identity"><span className="kooma-id-pulse"/><span>مساحة إدارة KOOMA</span><small>الاتصال المباشر</small></div><div className="kooma-nav-title">إدارة المنصة</div><nav aria-label="قائمة الإدارة">{nav.slice(0,5).filter(item=>canAccessRoute(session.user,item.page)).map(item=><button key={item.page} className={`nav-item kooma-nav-${item.page} ${page===item.page||(page==='companyDetail'&&item.page==='companies')?'active':''}`} aria-current={page===item.page||(page==='companyDetail'&&item.page==='companies')?'page':undefined} onClick={()=>visit(item.page)}><span className="kooma-nav-icon" aria-hidden="true"><item.icon size={18} strokeWidth={1.9}/></span><span>{item.title}</span></button>)}<div className="kooma-nav-title kooma-nav-subtitle">النظام والخدمات</div>{nav.slice(5).filter(item=>canAccessRoute(session.user,item.page)).map(item=><button key={item.page} className={`nav-item kooma-nav-${item.page} ${page===item.page?'active':''}`} aria-current={page===item.page?'page':undefined} onClick={()=>visit(item.page)}><span className="kooma-nav-icon" aria-hidden="true"><item.icon size={18} strokeWidth={1.9}/></span><span>{item.title}</span></button>)}</nav></div>
      <div className="sidebar-bottom"><div className="admin-avatar"><Users size={18}/></div><div><strong>{session.user.name || 'إدارة المنصة'}</strong><small>{session.user.role}</small></div><button className="icon-btn" aria-label="تسجيل الخروج" onClick={()=>{void signOut();}}><LogOut size={17}/></button></div>
    </aside>;
}
