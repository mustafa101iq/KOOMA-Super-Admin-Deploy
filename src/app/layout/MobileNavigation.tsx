import {ChevronLeft,Menu,Network,X} from 'lucide-react';

import {canAccessRoute} from '../../core/auth/permissions';

import type {AdminController} from '../controllers/useAdminController';
import {nav} from '../routes/navigation';
export function MobileNavigation({state}:{state:AdminController}){
 const {session,page,mobileMoreOpen,setMobileMoreOpen,visit,openMore}=state;
 return <><nav className="mobile-bottom-nav" aria-label="التنقل السريع بالموبايل">
      {nav.filter(item=>canAccessRoute(session.user,item.page)).filter(item=>['dashboard','companies','plans','payments'].includes(item.page)).map(item=><button key={item.page} type="button" className={page===item.page||(page==='companyDetail'&&item.page==='companies')?'active':''} aria-current={page===item.page||(page==='companyDetail'&&item.page==='companies')?'page':undefined} onClick={()=>visit(item.page)}><item.icon size={20} strokeWidth={2}/><span>{item.page==='companies'?'الشركات':item.page==='plans'?'الباقات':item.page==='payments'?'المدفوعات':'الرئيسية'}</span></button>)}
      <button type="button" className={['field','support','announcements','audit','settings'].includes(page)?'active v82-more-active':''} aria-label="فتح بقية أقسام الإدارة" aria-controls="v82-more-panel" aria-expanded={mobileMoreOpen} onClick={openMore}><Menu size={20}/><span>المزيد</span></button>
    </nav>
    {mobileMoreOpen&&<div className="v82-more-layer">
      <button type="button" className="v82-more-backdrop" aria-label="إغلاق قائمة المزيد" onClick={()=>setMobileMoreOpen(false)}/>
      <section id="v82-more-panel" className="v82-more-sheet" role="dialog" aria-modal="true" aria-labelledby="v82-more-title" dir="rtl">
        <div className="v82-sheet-handle" aria-hidden="true"/>
        <div className="v82-more-heading"><div className="v82-sheet-brand"><span className="v82-sheet-brandmark"><Network size={20}/></span><div><small>KOOMA ISP OS</small><h2 id="v82-more-title">كل أقسام المنصة</h2></div></div><button type="button" className="v82-sheet-close" autoFocus aria-label="إغلاق القائمة" onClick={()=>setMobileMoreOpen(false)}><X size={19}/></button></div>
        <p className="v82-more-intro">انتقلي بسرعة للقسم اللي تحتاجينه. البيانات الفعلية متوفرة فقط بالأقسام التي تم ربطها بالخادم.</p>
        <div className="v82-more-group-title"><span>بقية الأقسام</span><small>05 أقسام</small></div>
        <div className="v82-more-grid">
          {nav.filter(item=>canAccessRoute(session.user,item.page)).filter(item=>['field','support','announcements','audit','settings'].includes(item.page)).map(item=><button key={item.page} type="button" className={`v82-more-tile v82-more-${item.page} ${page===item.page?'is-selected':''}`} aria-current={page===item.page?'page':undefined} onClick={()=>visit(item.page)}><span className="v82-more-tile-icon"><item.icon size={22} strokeWidth={1.9}/></span><span className="v82-more-tile-label">{item.title}</span><ChevronLeft size={15} className="v82-tile-arrow"/></button>)}
        </div>
        <div className="v82-more-bottom"><span className="v82-more-demo-dot"/> مزامنة Platform API <span>·</span> KOOMA Super Admin</div>
      </section>
    </div>}

</>;
}
