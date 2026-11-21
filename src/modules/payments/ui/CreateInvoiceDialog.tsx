import {AlertTriangle, Check, FilePlus2, X} from 'lucide-react';
import type {InvoiceDraft} from '../models/invoice.request';
import {Money, NumberInput} from '../../../shared/format/index';

export interface InvoiceCompanyOption {id: string; name: string}

/** Create a platform licence invoice (POST /invoices, flat CreatePlatformInvoiceRequest body). */
export function CreateInvoiceDialog({draft, setDraft, confirmed, setConfirmed, companies, busy, error, fields, onClose, onSubmit}: {
  draft: InvoiceDraft; setDraft: (d: InvoiceDraft) => void; confirmed: boolean; setConfirmed: (v: boolean) => void;
  companies: InvoiceCompanyOption[]; busy: boolean; error: string; fields: Record<string, string[]>;
  onClose: () => void; onSubmit: () => void;
}) {
  const set = (patch: Partial<InvoiceDraft>) => { setDraft({...draft, ...patch}); setConfirmed(false); };
  const fieldError = (key: string) => fields[key]?.map(m => <small key={m} className="error" role="alert">{m}</small>);
  const company = companies.find(x => x.id === draft.tenantId);
  return <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="modal compact-modal kooma-invoice-dialog" role="dialog" aria-modal="true" aria-labelledby="create-invoice-title">
      <div className="modal-header"><div><h2 id="create-invoice-title"><FilePlus2 size={19} aria-hidden="true"/> إنشاء فاتورة ترخيص</h2><p>فاتورة اشتراك شركة في منصة KOOMA — تُحفظ على الخادم.</p></div><button type="button" className="icon-btn" disabled={busy} aria-label="إغلاق" onClick={onClose}><X size={18}/></button></div>
      <div className="modal-body">
        <fieldset className="kooma-payment-form" disabled={busy}>
          <label className="admin-form-field">الشركة<select value={draft.tenantId} onChange={e => set({tenantId: e.target.value})} aria-invalid={!!fields.tenant_id?.length}>
            <option value="">— اختاري الشركة —</option>
            {companies.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>{fieldError('tenant_id')}</label>
          <label className="admin-form-field">المبلغ (د.ع)<NumberInput value={draft.amount} onValueChange={v => set({amount: v})} maxDigits={10} max={2147483647} suffix="د.ع" placeholder="مثلاً 350,000" aria-invalid={!!fields.amount?.length}/>{fieldError('amount')}</label>
          <label className="admin-form-field">تاريخ الاستحقاق<input type="date" dir="ltr" value={draft.dueAt} onChange={e => set({dueAt: e.target.value})}/>{fieldError('due_at')}</label>
          <div className="kooma-invoice-period">
            <label className="admin-form-field">بداية الفترة (اختياري)<input type="date" dir="ltr" value={draft.periodStart} onChange={e => set({periodStart: e.target.value})}/>{fieldError('period_start')}</label>
            <label className="admin-form-field">نهاية الفترة (اختياري)<input type="date" dir="ltr" value={draft.periodEnd} min={draft.periodStart || undefined} onChange={e => set({periodEnd: e.target.value})}/>{fieldError('period_end')}</label>
          </div>
          <label className="admin-form-field">ملاحظة (اختياري)<textarea rows={2} maxLength={500} value={draft.note} onChange={e => set({note: e.target.value})}/>{fieldError('note')}</label>
          <label className="kooma-payment-confirm"><input type="checkbox" checked={draft.issue} onChange={e => set({issue: e.target.checked})}/> إصدار الفاتورة فوراً (بدون التحديد تُحفظ كمسودة)</label>
          <label className="kooma-payment-confirm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/> أؤكد إنشاء فاتورة بقيمة <Money value={draft.amount}/>{company ? <> لـ{company.name}</> : null}</label>
        </fieldset>
        {error && <p role="alert" className="kooma-live-error">{error}</p>}
        <p className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> قيد مالي حقيقي على الخادم (POST /invoices).</p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn light" disabled={busy} onClick={onClose}>إلغاء</button>
        <button type="button" className="btn blue" disabled={busy || !confirmed} onClick={onSubmit}><Check size={16} aria-hidden="true"/>{busy ? 'جارٍ الإنشاء...' : 'إنشاء الفاتورة'}</button>
      </div>
    </section>
  </div>;
}
