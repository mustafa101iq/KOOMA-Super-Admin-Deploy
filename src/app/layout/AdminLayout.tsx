import {Sidebar} from './Sidebar';
import {Header} from './Header';
import {MobileNavigation} from './MobileNavigation';
import {AppRoutes} from '../routes/AppRoutes';
import {CompanyModals} from '../../modules/companies/ui/CompanyModals';

import {CircleAlert,Sparkles,X} from 'lucide-react';

import type {AdminController} from '../controllers/useAdminController';

export function AdminLayout({state}:{state:AdminController}){
 const {page,sidebarOpen,setSidebarOpen,message,setMessage,dataErrors,setRefreshIndex}=state;
 return <div className="app-shell" dir="rtl">
    <a className="kooma-skip-link" href="#kooma-main">تخطي القائمة إلى المحتوى</a>
    {sidebarOpen&&<button className="overlay" type="button" aria-label="إغلاق القائمة" onClick={()=>setSidebarOpen(false)}/>}
    <Sidebar state={state}/>
    <div className="main-area"><Header state={state}/>
    <div className="demo-banner"><Sparkles size={15}/> البيانات التشغيلية حسب خدمات Platform API المتاحة. الفوترة والدعم المركزي والإعدادات العامة تنتظر عقود Backend؛ المعاينات التجريبية موسومة بوضوح.</div>
    {dataErrors.length>0&&<div className="kooma-api-status error" role="alert"><CircleAlert size={18}/><span>فشل تحميل بعض البيانات: {dataErrors.join(' | ')}</span><button type="button" onClick={()=>setRefreshIndex(i=>i+1)}>إعادة المحاولة</button></div>}
    <main id="kooma-main" tabIndex={-1} className={`main-content v8-page v8-page-${page}`}>
      <AppRoutes state={state}/>
    </main>
    </div>
    <MobileNavigation state={state}/>
<CompanyModals state={state}/>
    {message&&<div className="toast" role="status"><CircleAlert size={19}/><span>{message}</span><button className="icon-btn" onClick={()=>setMessage('')} aria-label="إغلاق التنبيه"><X size={16}/></button></div>}
  </div>;
}
