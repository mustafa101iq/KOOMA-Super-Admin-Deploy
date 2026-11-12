import {AddCompanyModal} from '../../../modules/companies/ui/AddCompanyModal';
import {RenewModal} from '../../../modules/subscriptions/ui/RenewSubscriptionModal';
import {CompanyActionDialog} from '../../../modules/companies/ui/CompanyAdminAccess';

import {hasPermission} from '../../../core/auth/permissions';

import type {AdminController} from '../../../app/controllers/useAdminController';

export function CompanyModals({state}:{state:AdminController}){
 const {session,setMessage,apiPlans,companies,addCompanyOpen,setAddCompanyOpen,renewCompanyId,setRenewCompanyId,companyAction,setCompanyAction,temporaryPassword,setTemporaryPassword,createCompany,renewCompany,confirmCompanyAction}=state;
 return <>    {addCompanyOpen&&hasPermission(session.user,'manageTenants')&&<AddCompanyModal onClose={()=>setAddCompanyOpen(false)} onCreate={createCompany} plans={apiPlans??[]} existingCompanies={companies}/>}
    {hasPermission(session.user,'manageSubscriptions')&&renewCompanyId&&companies.find(c=>c.id===renewCompanyId)&&<RenewModal company={companies.find(c=>c.id===renewCompanyId)!} onClose={()=>setRenewCompanyId(null)} onSave={renewCompany} monthlyPrice={apiPlans?.find(p=>p.id===companies.find(c=>c.id===renewCompanyId)?.package)?.monthly_price??null}/>}
    {companyAction&&hasPermission(session.user,companyAction.kind==='trial'?'manageSubscriptions':'manageTenants')&&companies.find(c=>c.id===companyAction.id)&&<CompanyActionDialog company={companies.find(c=>c.id===companyAction.id)!} action={companyAction.kind} onClose={()=>setCompanyAction(null)} onConfirm={confirmCompanyAction}/>}
    {temporaryPassword&&<div className="modal-backdrop" dir="rtl"><section className="modal compact-modal" role="dialog" aria-modal="true" aria-label="كلمة المرور المؤقتة للمالك">
      <div className="modal-header"><div><h2>كلمة مرور مؤقتة للمالك</h2><p>تظهر مرة واحدة فقط. انسخيها وسلّميها للمالك عبر قناة آمنة.</p></div></div>
      <div className="modal-body"><p className="demo-warning">لا تحفظيها في صور أو محادثات عامة. سيتم إخفاؤها عند الإغلاق.</p><input type="text" dir="ltr" aria-label="كلمة المرور المؤقتة" readOnly value={temporaryPassword} style={{width:'100%',padding:12,border:'1px solid #d5dce9',borderRadius:8}}/></div>
      <div className="modal-footer"><button type="button" className="btn light" onClick={()=>{void navigator.clipboard.writeText(temporaryPassword).catch(()=>setMessage('تعذّر النسخ التلقائي. انسخي كلمة المرور يدوياً.'));}}>نسخ كلمة المرور</button><button type="button" className="btn blue" onClick={()=>setTemporaryPassword(null)}>تم، إخفاء كلمة المرور</button></div>
    </section></div>}
</>;
}
