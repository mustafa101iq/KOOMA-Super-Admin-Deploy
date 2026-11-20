import {useState} from 'react';
import { Check, CircleAlert, X } from 'lucide-react';
import type {Company} from '../../../mocks/data';
import {Money} from '../../../shared/format/index';

export function RenewModal({company,onClose,onSave,monthlyPrice}:{company:Company;onClose:()=>void;onSave:(months:number)=>Promise<void>;monthlyPrice:number|null}){
  const [months,setMonths]=useState(1);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const save=async()=>{
    if(busy)return;
    setBusy(true);setError('');
    try{await onSave(months);}catch(cause){setError(cause instanceof Error?cause.message:'تعذر تجديد الاشتراك.');}
    finally{setBusy(false);}
  };
  return <div className="modal-backdrop" dir="rtl" onMouseDown={e=>{if(!busy&&e.target===e.currentTarget)onClose();}}><section className="modal compact-modal" role="dialog" aria-modal="true" aria-labelledby="renew-title"><div className="modal-header"><div><h2 id="renew-title">تجديد ترخيص {company.name}</h2><p>سيتم تمديد صلاحية الترخيص مباشرةً في النظام.</p></div><button type="button" className="icon-btn" disabled={busy} aria-label="إغلاق" onClick={onClose}><X/></button></div><div className="modal-body"><h3>مدة التجديد</h3><div className="duration-options">{[1,3,6,12].map(m=><button type="button" disabled={busy} className={months===m?'active':''} onClick={()=>setMonths(m)} key={m}>{m===12?'سنة كاملة':`${m} شهر`}</button>)}</div><div className="renewal-total"><span>التكلفة التقديرية حسب الباقة</span><strong>{monthlyPrice===null?'غير متوفر':<Money value={monthlyPrice*months}/>}</strong></div><p className="demo-warning"><CircleAlert size={17}/> سيتم تحديث الترخيص على الخادم. التجديد هنا لا يسجّل دفعة مالية ولا يصدر إيصالاً.</p>{error&&<p role="alert" className="error">{error}</p>}</div><div className="modal-footer"><button type="button" disabled={busy} className="btn light" onClick={onClose}>إلغاء</button><button type="button" disabled={busy} className="btn blue" onClick={()=>{void save();}}><Check size={16}/>{busy?'جارٍ التجديد...':'تأكيد التجديد'}</button></div></section></div>;
}
