import {useState} from 'react';
import { Check, CircleAlert, X } from 'lucide-react';
import type {Company} from '../../../mocks/data';
import {loadCatalog} from '../plans/planCatalog';
import {formatIqd as money} from '../../../core/money';
export function RenewModal({ company,onClose,onSave }: {company:Company;onClose:()=>void;onSave:(months:number)=>void}){
  const [months,setMonths]=useState(1);
  const price=loadCatalog().find(p=>p.id===company.package)?.monthly_price??0;
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><section className="modal compact-modal" role="dialog" aria-modal="true" aria-labelledby="renew-title"><div className="modal-header"><div><h2 id="renew-title">تجديد ترخيص {company.name}</h2><p>تجربة واجهة فقط — بدون دفع أو تغيير بيانات حقيقية</p></div><button className="icon-btn" aria-label="إغلاق" onClick={onClose}><X/></button></div><div className="modal-body"><h3>مدة التجديد</h3><div className="duration-options">{[1,3,6,12].map(m=><button className={months===m?'active':''} onClick={()=>setMonths(m)} key={m}>{m===12?'سنة كاملة':`${m} شهر`}</button>)}</div><div className="renewal-total"><span>المبلغ المرجعي</span><strong>{money(price*months)}</strong></div><p className="demo-warning"><CircleAlert size={17}/> الضغط على تأكيد سيحدّث تاريخ الانتهاء داخل الواجهة فقط.</p></div><div className="modal-footer"><button className="btn light" onClick={onClose}>إلغاء</button><button className="btn blue" onClick={()=>onSave(months)}><Check size={16}/> تأكيد تجريبي</button></div></section></div>;
}

