import {NotificationsCenter} from '../../modules/notifications/ui/NotificationsCenter';
import {usePlatformNotificationsAdapter} from '../../modules/notifications/controllers/usePlatformNotificationsAdapter';

import {Bell,ChevronLeft,Menu,Plus,Search,SlidersHorizontal,Users} from 'lucide-react';

import {hasPermission} from '../../core/auth/permissions';

import type {AdminController} from '../controllers/useAdminController';

export function Header({state}:{state:AdminController}){
 const notifications=usePlatformNotificationsAdapter(state.session.access_token);
 const {session,page,sidebarOpen,setSidebarOpen,mobileSearchOpen,setMobileSearchOpen,setMessage,notificationOpen,setNotificationOpen,search,setSearch,currentNavigation,CurrentIcon,visit,setAddCompanyOpen}=state;
 return <header className={`topbar kooma-final-topbar kooma-topbar-${page}`}><div className="topbar-right"><button className="menu-button icon-btn" aria-label="فتح القائمة" aria-controls="kooma-sidebar" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(true)}><Menu size={22}/></button><span className="crumb-muted">المنصة</span><ChevronLeft size={13}/><span className={`kooma-header-page kooma-header-${page}`}><span className="kooma-header-icon" aria-hidden="true"><CurrentIcon size={18} strokeWidth={2}/></span><strong>{currentNavigation.title}</strong></span></div>
      <div className="v82-mobile-header-actions">
        <button type="button" className="mobile-search-toggle icon-btn" aria-label={mobileSearchOpen?'إغلاق البحث':'فتح البحث'} aria-expanded={mobileSearchOpen} onClick={()=>{setNotificationOpen(false);setMobileSearchOpen(v=>!v);}}><Search size={19}/></button>
        <div className="notification-anchor v82-mobile-notification">
          <button type="button" className={`round-btn v82-bell-button ${notificationOpen?'is-open':''}`} aria-label="مركز إشعارات المنصة" aria-expanded={notificationOpen} onClick={()=>{setMobileSearchOpen(false);setNotificationOpen(v=>!v);}}><Bell size={19}/></button>
          {notificationOpen&&<NotificationsCenter onClose={()=>setNotificationOpen(false)} onNavigate={visit} adapter={notifications}/>}
        </div>
      </div>
      <label className={`global-search ${mobileSearchOpen?'mobile-expanded':''}`}><Search size={17}/><input placeholder="بحث عن شركة، برج، معرف..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){visit('companies');}}}/></label>
      <span className={`mobile-current-page kooma-mobile-page kooma-header-${page}`} aria-live="polite"><span className="kooma-header-icon" aria-hidden="true"><CurrentIcon size={18} strokeWidth={2}/></span><span className="kooma-mobile-page-label">{currentNavigation.title}</span></span>
      <div className="topbar-left"><div className="uptime"><span className="live-indicator"/> اتصال Platform API <b>LIVE</b></div>{hasPermission(session.user,'manageTenants')&&<button className="btn blue top-create" onClick={()=>setAddCompanyOpen(true)}><Plus size={16}/> شركة جديدة</button>}<div className="notification-anchor"><button className="round-btn" aria-label="الإشعارات" onClick={()=>setNotificationOpen(v=>!v)}><Bell size={18}/></button>{notificationOpen&&<NotificationsCenter onClose={()=>setNotificationOpen(false)} onNavigate={visit} adapter={notifications}/>}</div><button className="round-btn" aria-label="الإعدادات" onClick={()=>visit('settings')}><SlidersHorizontal size={18}/></button><button className="round-btn user-icon" aria-label="حساب الإدارة" onClick={()=>setMessage(`المسؤول: ${session.user.name} — ${session.user.username}`)}> <Users size={18}/></button></div>
    </header>;
}
