import {AlertTriangle, ArrowDownToLine, BadgeCheck, Check, CreditCard, FilePlus2, FileText, RefreshCcw, Wallet, X} from 'lucide-react';
import {CreateInvoiceDialog, type InvoiceCompanyOption} from './CreateInvoiceDialog';
import {isIssuable, isPayable} from '../models/payment.rules';
import {isEditableInvoice} from '../models/invoice.request';
import {CollectionReport} from './CollectionReport';
import {useInvoicesController, paymentMethodLabel, type PaymentMethod} from '../controllers/useInvoicesController';
import {invoiceStatusLabel, type Invoice, type InvoiceStatus} from '../models/invoice.normalize';
import {StatTile} from '../../../shared/ui/SectionHero';
import {SearchBox, StatePill, Empty, downloadCsv} from '../../../shared/ui/platformSections';
import {ServiceState} from '../../../shared/ui/ServiceState';
import {Count, DateText, Ltr, Money, NumberInput, formatDate} from '../../../shared/format/index';

const stateKind = (s: InvoiceStatus) => s === 'partial' ? 'pending' : s === 'cancelled' ? 'rejected' : s;

/** Platform licence invoices (KOOMA SaaS) — live from GET /invoices. */
export function InvoicesPanel({token, canRecord, canCreate = canRecord, companies = []}: {token: string; canRecord: boolean; canCreate?: boolean; companies?: InvoiceCompanyOption[]}) {
  const c = useInvoicesController({token, canRecord, canCreate});
  const {selected, draft} = c;
  const exportRows = () => downloadCsv('kooma-platform-invoices.csv',
    ['Invoice', 'Company', 'Plan', 'Amount IQD', 'Paid IQD', 'Balance IQD', 'Issued', 'Due', 'Status'],
    c.filtered.map(x => [x.number || x.id, x.tenantName, x.planName, x.amount ?? '', x.paidAmount ?? '', x.balance ?? '', formatDate(x.issuedAt, ''), formatDate(x.dueAt, ''), invoiceStatusLabel[x.status]]));
  const share = (n: number) => c.totals.count ? Math.round(n / c.totals.count * 100) : 0;

  return <>
    {c.error ? <ServiceState error={c.error} onRetry={() => void c.load()} busy={c.loading}/> : <>
      <div className="sx-tiles">
        <StatTile icon={FileText} tone="blue" label="الفواتير" value={c.totals.count} hint={c.truncated ? 'أول 1,000 فاتورة فقط' : 'كل فواتير المنصة المحمّلة'} share={100}/>
        <StatTile icon={BadgeCheck} tone="mint" label="المبالغ المسددة" value={<Money value={c.totals.paid}/>} hint="مجموع ما سُجّل كمدفوع"/>
        <StatTile icon={Wallet} tone="amber" label="المبالغ المستحقة" value={<Money value={c.totals.outstanding}/>} hint="الرصيد غير المسدد"/>
        <StatTile icon={AlertTriangle} tone="rose" label="فواتير متأخرة" value={c.totals.overdue} hint={c.totals.overdue ? <>بقيمة <Money value={c.totals.overdueAmount}/></> : 'لا توجد متأخرات'} share={share(c.totals.overdue)} active={c.filter === 'overdue'} onClick={() => c.setFilter(c.filter === 'overdue' ? 'all' : 'overdue')}/>
      </div>
    </>}
    {!c.error && !c.loading && c.items.length > 0 && <CollectionReport invoices={c.items}/>}
    <section className="panel admin-section-panel" aria-busy={c.loading}>
      <div className="admin-panel-bar">
        <div><h2>سجل فواتير تراخيص المنصة</h2><p>مباشرة من الخادم (GET /invoices) — فواتير اشتراك الشركات في KOOMA، وليست جباية مشتركي الإنترنت.</p></div>
        <div className="admin-toolbar">
          <SearchBox value={c.query} onChange={c.setQuery} placeholder="شركة أو رقم فاتورة"/>
          <select value={c.filter} onChange={e => c.setFilter(e.target.value as typeof c.filter)} aria-label="فلتر حالة الفاتورة">
            <option value="all">كل الحالات</option>
            {(['pending', 'partial', 'overdue', 'paid', 'cancelled'] as const).map(s => <option key={s} value={s}>{invoiceStatusLabel[s]}</option>)}
          </select>
          <button type="button" className="btn light small" disabled={c.loading} onClick={() => void c.load()}><RefreshCcw size={15} aria-hidden="true"/> تحديث</button>
          <button type="button" className="btn light small" disabled={!c.filtered.length} onClick={exportRows}><ArrowDownToLine size={15} aria-hidden="true"/> CSV</button>
          {canCreate && <button type="button" className="btn blue small" disabled={c.loading} onClick={c.openCreate}><FilePlus2 size={15} aria-hidden="true"/> إنشاء فاتورة</button>}
        </div>
      </div>
      {c.notice && <p role="status" className="kooma-live-success">{c.notice}</p>}
      {c.loading && <p role="status" className="kooma-live-muted">جارٍ جلب الفواتير من الخادم...</p>}
      {!c.loading && !c.error && <>
        <div className="admin-table-scroller"><table className="admin-table"><thead><tr><th>الفاتورة</th><th>الشركة</th><th>الباقة</th><th>المبلغ</th><th>المتبقي</th><th>الاستحقاق</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>
          {c.filtered.map(x => <tr key={x.id}>
            <td><Ltr>{x.number || x.id.slice(0, 8)}</Ltr></td>
            <td><strong>{x.tenantName}</strong></td>
            <td>{x.planName || '—'}</td>
            <td className="admin-number"><Money value={x.amount}/></td>
            <td className="admin-number"><Money value={x.status === 'paid' ? 0 : x.balance}/></td>
            <td><DateText value={x.dueAt}/></td>
            <td><StatePill kind={stateKind(x.status)} label={invoiceStatusLabel[x.status]}/></td>
            <td><button type="button" className="btn light small" onClick={() => void c.open(x)}>التفاصيل</button></td>
          </tr>)}
        </tbody></table></div>
        <div className="admin-mobile-stack">{c.filtered.map(x => <article className="admin-record" key={x.id}>
          <div className="admin-record-head"><div><strong>{x.tenantName}</strong><small><Ltr>{x.number || x.id.slice(0, 8)}</Ltr></small></div><StatePill kind={stateKind(x.status)} label={invoiceStatusLabel[x.status]}/></div>
          <div className="admin-fact-grid">
            <div><span>المبلغ</span><strong><Money value={x.amount}/></strong></div>
            <div><span>المتبقي</span><strong><Money value={x.status === 'paid' ? 0 : x.balance}/></strong></div>
            <div><span>الباقة</span><strong>{x.planName || '—'}</strong></div>
            <div><span>الاستحقاق</span><strong><DateText value={x.dueAt}/></strong></div>
          </div>
          <button type="button" className="btn light full" onClick={() => void c.open(x)}>التفاصيل</button>
        </article>)}</div>
        {c.filtered.length === 0 && <Empty title={c.items.length ? 'ماكو فواتير تطابق البحث' : 'لا توجد فواتير على الخادم بعد'}/>}
      </>}
    </section>

    {c.createDraft && <CreateInvoiceDialog draft={c.createDraft} setDraft={c.setCreateDraft} confirmed={c.createConfirm} setConfirmed={c.setCreateConfirm} companies={companies} busy={c.busy} error={c.formError} fields={c.fields} onClose={c.closeCreate} onSubmit={() => void c.submitCreate()}/>}
    {selected && <div className="modal-backdrop" dir="rtl" onMouseDown={e => { if (e.target === e.currentTarget) c.close(); }}>
      <section className="modal compact-modal kooma-invoice-dialog" role="dialog" aria-modal="true" aria-labelledby="invoice-title">
        <div className="modal-header"><div><h2 id="invoice-title"><CreditCard size={19} aria-hidden="true"/> فاتورة <Ltr>{selected.number || selected.id.slice(0, 8)}</Ltr></h2><p>{selected.tenantName}{selected.planName ? ` · ${selected.planName}` : ''}</p></div><button type="button" className="icon-btn" disabled={c.busy} aria-label="إغلاق" onClick={c.close}><X size={18}/></button></div>
        <div className="modal-body">
          {c.detailLoading && <p role="status" className="kooma-live-muted">جارٍ تحميل تفاصيل الفاتورة...</p>}
          {c.detailError && <ServiceState error={c.detailError}/>}
          <InvoiceFacts invoice={selected}/>
          {selected.payments.length > 0 && <>
            <h3>الدفعات المسجّلة</h3>
            <ul className="kooma-invoice-payments">{selected.payments.map(p => <li key={p.id}><Money value={p.amount}/><span>{paymentMethodLabel[p.method as PaymentMethod] ?? p.method ?? '—'}</span>{p.reference && <Ltr>{p.reference}</Ltr>}<DateText value={p.paidAt}/></li>)}</ul>
          </>}
          {draft && <fieldset className="kooma-payment-form" disabled={c.busy}>
            <legend>تسجيل دفعة على هذه الفاتورة</legend>
            <label className="admin-form-field">المبلغ المستلم (د.ع)<NumberInput value={draft.amount} onValueChange={v => c.setDraft({...draft, amount: v})} maxDigits={12} suffix="د.ع" aria-invalid={!!c.fields.amount?.length}/>{c.fields.amount?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <label className="admin-form-field">طريقة الدفع<select value={draft.method} onChange={e => c.setDraft({...draft, method: e.target.value as PaymentMethod})}>{(Object.keys(paymentMethodLabel) as PaymentMethod[]).map(m => <option key={m} value={m}>{paymentMethodLabel[m]}</option>)}</select>{c.fields.method?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <label className="admin-form-field">رقم المرجع / الوصل (اختياري)<input dir="ltr" maxLength={120} value={draft.reference} onChange={e => c.setDraft({...draft, reference: e.target.value})}/>{c.fields.reference?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <label className="admin-form-field">تاريخ الدفع<input type="date" dir="ltr" max={new Date().toLocaleDateString('en-CA')} value={draft.paidAt} onChange={e => c.setDraft({...draft, paidAt: e.target.value})}/>{c.fields.paid_at?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <label className="kooma-payment-confirm"><input type="checkbox" checked={draft.confirmed} onChange={e => c.setDraft({...draft, confirmed: e.target.checked})}/> أؤكد أن المبلغ <Money value={draft.amount}/> استُلم فعلياً</label>
          </fieldset>}
          {c.editDraft && <fieldset className="kooma-payment-form" disabled={c.busy}>
            <legend>تعديل الفاتورة</legend>
            <label className="admin-form-field">المبلغ (د.ع)<NumberInput value={c.editDraft.amount} maxDigits={10} max={2147483647} suffix="د.ع" onValueChange={v => { c.setEditDraft({...c.editDraft!, amount: v}); c.setEditConfirm(false); }}/>{c.fields.amount?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <label className="admin-form-field">تاريخ الاستحقاق<input type="date" dir="ltr" value={c.editDraft.dueAt} onChange={e => { c.setEditDraft({...c.editDraft!, dueAt: e.target.value}); c.setEditConfirm(false); }}/>{c.fields.due_at?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            <div className="kooma-invoice-period">
              <label className="admin-form-field">بداية الفترة<input type="date" dir="ltr" value={c.editDraft.periodStart} onChange={e => { c.setEditDraft({...c.editDraft!, periodStart: e.target.value}); c.setEditConfirm(false); }}/></label>
              <label className="admin-form-field">نهاية الفترة<input type="date" dir="ltr" value={c.editDraft.periodEnd} min={c.editDraft.periodStart || undefined} onChange={e => { c.setEditDraft({...c.editDraft!, periodEnd: e.target.value}); c.setEditConfirm(false); }}/>{c.fields.period_end?.map(m => <small key={m} className="error" role="alert">{m}</small>)}</label>
            </div>
            <label className="admin-form-field">ملاحظة<textarea rows={2} maxLength={500} value={c.editDraft.note} onChange={e => { c.setEditDraft({...c.editDraft!, note: e.target.value}); c.setEditConfirm(false); }}/></label>
            <label className="kooma-payment-confirm"><input type="checkbox" checked={c.editConfirm} onChange={e => c.setEditConfirm(e.target.checked)}/> أؤكد تعديل الفاتورة على الخادم</label>
          </fieldset>}
          {c.voidConfirm && <p className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> سيتم إلغاء الفاتورة على الخادم (الحالة void) ولا يمكن الدفع عليها بعد ذلك. اضغط «تأكيد الإلغاء» للمتابعة.</p>}
          {c.formError && <p role="alert" className="kooma-live-error">{c.formError}</p>}
          {draft && <p className="demo-warning"><AlertTriangle size={16} aria-hidden="true"/> هذا قيد مالي حقيقي على الخادم (POST /invoices/{'{id}'}/payments) ويُرسل مع مفتاح منع التكرار.</p>}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn light" disabled={c.busy} onClick={draft ? () => c.setDraft(null) : c.editDraft ? () => c.setEditDraft(null) : c.close}>{draft ? 'إلغاء الدفعة' : c.editDraft ? 'إلغاء التعديل' : 'إغلاق'}</button>
          {canCreate && !draft && !c.editDraft && isEditableInvoice(selected) && <button type="button" className="btn light" disabled={c.busy} onClick={c.startEdit}>تعديل</button>}
          {canCreate && !draft && !c.editDraft && isEditableInvoice(selected) && <button type="button" className="btn kooma-danger-button" disabled={c.busy} onClick={() => void c.voidSelected()}>{c.voidConfirm ? 'تأكيد الإلغاء' : 'إلغاء الفاتورة'}</button>}
          {c.editDraft && <button type="button" className="btn blue" disabled={c.busy || !c.editConfirm} onClick={() => void c.submitEdit()}><Check size={16} aria-hidden="true"/>{c.busy ? 'جارٍ الحفظ...' : 'حفظ التعديل'}</button>}
          {canRecord && !draft && !c.editDraft && isIssuable(selected.rawStatus) && <button type="button" className="btn blue" disabled={c.busy} onClick={() => void c.issueSelected()}><Check size={16} aria-hidden="true"/>{c.busy ? 'جارٍ الإصدار...' : 'إصدار الفاتورة'}</button>}
          {canRecord && !draft && !c.editDraft && isPayable(selected.rawStatus) && <button type="button" className="btn blue" onClick={c.startPayment}><Wallet size={16} aria-hidden="true"/> تسجيل دفعة</button>}
          {draft && <button type="button" className="btn blue" disabled={c.busy || !draft.confirmed} onClick={() => void c.submitPayment()}><Check size={16} aria-hidden="true"/>{c.busy ? 'جارٍ التسجيل...' : 'تأكيد تسجيل الدفعة'}</button>}
        </div>
      </section>
    </div>}
  </>;
}

function InvoiceFacts({invoice: x}: {invoice: Invoice}) {
  return <div className="admin-fact-grid kooma-invoice-facts">
    <div><span>الحالة</span><strong><StatePill kind={stateKind(x.status)} label={invoiceStatusLabel[x.status]}/></strong></div>
    <div><span>المبلغ</span><strong><Money value={x.amount}/></strong></div>
    <div><span>المدفوع</span><strong><Money value={x.paidAmount ?? (x.status === 'paid' ? x.amount : 0)}/></strong></div>
    <div><span>المتبقي</span><strong><Money value={x.status === 'paid' ? 0 : x.balance}/></strong></div>
    <div><span>تاريخ الإصدار</span><strong><DateText value={x.issuedAt}/></strong></div>
    <div><span>الاستحقاق</span><strong><DateText value={x.dueAt}/></strong></div>
    {x.period && <div><span>الفترة</span><strong><Ltr>{x.period}</Ltr></strong></div>}
    {x.paidAt && <div><span>تاريخ السداد</span><strong><DateText value={x.paidAt}/></strong></div>}
    {x.currency && x.currency.toUpperCase() !== 'IQD' && <div><span>العملة</span><strong><Ltr>{x.currency}</Ltr></strong></div>}
    <div><span>عدد الدفعات</span><strong><Count value={x.payments.length}/></strong></div>
  </div>;
}
