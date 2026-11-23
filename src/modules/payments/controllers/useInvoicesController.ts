import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {invoicesService} from '../services/invoices.service';
import {invoiceTotals, normalizeInvoice, normalizeInvoices, type Invoice, type InvoiceStatus} from '../models/invoice.normalize';
import {collectPages} from '../../../shared/api/collectPages';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';
import {toIsoLocalDate} from '../../../core/money';
import {IdempotencyKeys, bodySignature, describePaymentError, isIssuable, isPayable, paidAtFor, type PaymentMethod} from '../models/payment.rules';
import {blankInvoiceDraft, buildCreateInvoiceRequest, buildUpdateInvoiceRequest, isEditableInvoice, VOID_STATUS, type InvoiceDraft, type InvoiceEditDraft} from '../models/invoice.request';

export {paymentMethodLabel, type PaymentMethod} from '../models/payment.rules';
export interface PaymentDraft {amount: number | null; method: PaymentMethod; reference: string; paidAt: string; confirmed: boolean}

/** Swagger: CreatePlatformInvoicePaymentRequest.amount is integer<int32>, min 1. */
export const INT32_MAX = 2_147_483_647;
const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `pay-${Date.now()}-${Math.random().toString(16).slice(2)}`);

export function useInvoicesController({token, canRecord, canCreate = canRecord}: {token: string; canRecord: boolean; canCreate?: boolean}) {
  const api = useFeatureService(invoicesService, 'invoices', ['list', 'get']);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reread = useCallback(async (invoiceId: string) => { try { const full = normalizeInvoice(await api.get(token, invoiceId)); if (full) setSelected(prev => prev && prev.id === invoiceId ? {...prev, ...full, tenantName: full.tenantName !== '—' ? full.tenantName : prev.tenantName} : prev); } catch { /* keep the shown error */ } }, [token]);
  const [items, setItems] = useState<Invoice[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorView | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | InvoiceStatus>('all');
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<ApiErrorView | null>(null);
  const [draft, setDraft] = useState<PaymentDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');
  const generation = useRef(0);
  const keys = useRef(new IdempotencyKeys(newKey));
  const [createDraft, setCreateDraft] = useState<InvoiceDraft | null>(null);
  const [createConfirm, setCreateConfirm] = useState(false);
  const [editDraft, setEditDraft] = useState<InvoiceEditDraft | null>(null);
  const [editConfirm, setEditConfirm] = useState(false);
  const [voidConfirm, setVoidConfirm] = useState(false);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true); setError(null);
    try {
      const result = await collectPages((page, perPage) => api.list(token, page, perPage), raw => normalizeInvoices(raw));
      if (current === generation.current) { setItems(result.items); setTruncated(result.truncated); }
    } catch (e) { if (current === generation.current) setError(describeApiError(e, 'خدمة الفواتير')); }
    finally { if (current === generation.current) setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  async function open(invoice: Invoice) {
    setSelected(invoice); setDraft(null); setFormError(''); setFields({}); setDetailError(null); setDetailLoading(true);
    try {
      const full = normalizeInvoice(await api.get(token, invoice.id));
      if (full) setSelected(prev => prev && prev.id === invoice.id ? {...invoice, ...full, tenantName: full.tenantName !== '—' ? full.tenantName : invoice.tenantName} : prev);
    } catch (e) { setDetailError(describeApiError(e, 'تفاصيل الفاتورة')); }
    finally { setDetailLoading(false); }
  }
  function close() { if (!busy) { setSelected(null); setDraft(null); setEditDraft(null); setEditConfirm(false); setVoidConfirm(false); } }

  function startPayment() {
    if (!selected || !canRecord || !isPayable(selected.rawStatus)) return;
    keys.current.reset();
    setDraft({amount: selected.balance ?? selected.amount ?? null, method: 'cash', reference: '', paidAt: toIsoLocalDate(new Date()), confirmed: false});
    setFormError(''); setFields({});
  }

  /** Draft → issued (PATCH /invoices/{id} {"status":"issued"}); a real write, only on the user's click. */
  async function issueSelected() {
    if (!selected || busy || !canRecord || !isIssuable(selected.rawStatus)) return;
    setBusy(true); setFormError('');
    try {
      await api.update(token, selected.id, {status: 'issued'});
      setNotice(`أُصدرت الفاتورة ${selected.number || selected.id}؛ يمكنك تسجيل الدفعة الآن.`);
      await reread(selected.id);
      void load();
    } catch (e) { const v = describeApiError(e, 'إصدار الفواتير'); setFormError(`${v.title}: ${v.message}`); }
    finally { setBusy(false); }
  }

  async function submitPayment() {
    if (!selected || !draft || busy || !canRecord) return;
    if (!isPayable(selected.rawStatus)) { setFormError('الفاتورة ليست في حالة تسمح بالدفع (يجب أن تكون مُصدرة أو مسددة جزئياً).'); return; }
    if (!draft.amount || draft.amount <= 0 || !Number.isSafeInteger(draft.amount)) { setFormError('أدخل مبلغاً صحيحاً أكبر من صفر بالدينار العراقي.'); return; }
    if (draft.amount > INT32_MAX) { setFormError('المبلغ أكبر من الحد الذي يقبله الخادم (2,147,483,647 د.ع).'); return; }
    if (selected.balance !== null && selected.balance > 0 && draft.amount > selected.balance) { setFormError(`المبلغ أكبر من الرصيد المتبقي (${selected.balance.toLocaleString('en-US')} د.ع).`); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.paidAt)) { setFormError('اختر تاريخ الدفع.'); return; }
    if (draft.paidAt > toIsoLocalDate(new Date())) { setFormError('تاريخ الدفع لا يمكن أن يكون في المستقبل.'); return; }
    if (draft.reference.trim().length > 120) { setFormError('رقم المرجع بحد أقصى 120 حرفاً.'); return; }
    if (!draft.confirmed) { setFormError('أكّد استلام المبلغ فعلياً قبل التسجيل.'); return; }
    const paid_at = paidAtFor(draft.paidAt);
    const body = {amount: draft.amount, method: draft.method, reference: draft.reference.trim() || null, ...(paid_at ? {paid_at} : {})};
    const idempotency_key = keys.current.keyFor(bodySignature(body));
    setBusy(true); setFormError(''); setFields({});
    try {
      await api.recordPayment(token, selected.id, {...body, idempotency_key});
      setNotice(`سُجّلت دفعة للفاتورة ${selected.number || selected.id} على الخادم.`);
      setDraft(null);
      await reread(selected.id);
      void load();
    } catch (e) {
      const known = describePaymentError(e);
      const serverFailure = e instanceof PlatformApiError && (e.status >= 500 || e.status === 0);
      if (known) {
        setFormError(known.message);
        if (known.action === 'rotate-key') keys.current.rotate();
        if (known.action === 'reload') { await reread(selected.id); if (e instanceof PlatformApiError && e.code !== 'amount_exceeds_balance') setDraft(null); }
        if (known.action === 'issue-first') { await reread(selected.id); setDraft(null); }
      } else {
        const view = describeApiError(e, 'تسجيل الدفعات');
        // A 5xx/network failure may still have stored the payment. A retry from this window reuses the same key and body, so it cannot double-charge.
        setFormError(`${view.title}: ${view.message}${serverFailure ? ' أُعيدت قراءة الفاتورة للتأكد هل سُجّلت الدفعة؛ إعادة المحاولة بنفس البيانات آمنة (نفس مفتاح منع التكرار).' : ''}`);
        if (serverFailure) await reread(selected.id);
      }
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(false); }
  }

  /** Edit amount/dates/note of a draft or issued invoice without payments (PATCH /invoices/{id}). */
  function startEdit() {
    if (!selected || !canCreate || !isEditableInvoice(selected)) return;
    setEditDraft({amount: selected.amount, dueAt: selected.dueAt.slice(0, 10), periodStart: selected.periodStart.slice(0, 10), periodEnd: selected.periodEnd.slice(0, 10), note: selected.note});
    setEditConfirm(false); setVoidConfirm(false); setDraft(null); setFormError(''); setFields({});
  }
  async function submitEdit() {
    if (!selected || !editDraft || busy || !canCreate) return;
    const built = buildUpdateInvoiceRequest(editDraft, selected);
    if (!built.ok) { setFormError(built.message); if (built.field) setFields({[built.field]: [built.message]}); return; }
    if (!editConfirm) { setFormError('أكّد تعديل الفاتورة على الخادم أولاً.'); return; }
    setBusy(true); setFormError(''); setFields({});
    try {
      await api.update(token, selected.id, built.request);
      setNotice(`عُدّلت الفاتورة ${selected.number || selected.id}.`); setEditDraft(null); setEditConfirm(false);
      await reread(selected.id); void load();
    } catch (e) { const v = describeApiError(e, 'تعديل الفواتير'); setFormError(`${v.title}: ${v.message}`); if (e instanceof PlatformApiError) setFields(validationFields(e.details)); }
    finally { setBusy(false); }
  }
  /** Cancel = PATCH {"status":"void"}; only for drafts/issued invoices with no payment. */
  async function voidSelected() {
    if (!selected || busy || !canCreate || !isEditableInvoice(selected)) return;
    if (!voidConfirm) { setVoidConfirm(true); setFormError(''); return; }
    setBusy(true); setFormError('');
    try {
      await api.update(token, selected.id, {status: VOID_STATUS});
      setNotice(`أُلغيت الفاتورة ${selected.number || selected.id}.`); setVoidConfirm(false); setEditDraft(null);
      await reread(selected.id); void load();
    } catch (e) { const v = describeApiError(e, 'إلغاء الفواتير'); setFormError(`${v.title}: ${v.message}`); setVoidConfirm(false); }
    finally { setBusy(false); }
  }

  function openCreate() { if (!canCreate) return; setCreateDraft(blankInvoiceDraft(toIsoLocalDate(new Date()))); setCreateConfirm(false); setFormError(''); setFields({}); }
  function closeCreate() { if (!busy) { setCreateDraft(null); setCreateConfirm(false); } }

  /** POST /invoices with the flat CreatePlatformInvoiceRequest body (see invoice.request.ts). */
  async function submitCreate() {
    if (!createDraft || busy || !canCreate) return;
    const built = buildCreateInvoiceRequest(createDraft);
    if (!built.ok) { setFormError(built.message); setFields({[built.field]: [built.message]}); return; }
    if (!createConfirm) { setFormError('أكّد إنشاء الفاتورة على الخادم أولاً.'); return; }
    setBusy(true); setFormError(''); setFields({});
    try {
      await api.create(token, built.request);
      setNotice(built.request.issue ? 'أُنشئت الفاتورة وأُصدرت على الخادم.' : 'أُنشئت الفاتورة كمسودة على الخادم.');
      setCreateDraft(null); setCreateConfirm(false);
      await load();
    } catch (e) {
      const view = describeApiError(e, 'إنشاء الفواتير');
      setFormError(`${view.title}: ${view.message}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
    } finally { setBusy(false); }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return items.filter(x => (filter === 'all' || x.status === filter) && `${x.number} ${x.id} ${x.tenantName} ${x.planName}`.toLocaleLowerCase().includes(q));
  }, [items, query, filter]);
  const totals = useMemo(() => invoiceTotals(items), [items]);

  return {items, filtered, totals, truncated, loading, error, load, query, setQuery, filter, setFilter,
    selected, open, close, detailLoading, detailError, draft, setDraft, startPayment, submitPayment, issueSelected, busy, formError, fields, notice, setNotice,
    createDraft, setCreateDraft, createConfirm, setCreateConfirm, openCreate, closeCreate, submitCreate,
    editDraft, setEditDraft, editConfirm, setEditConfirm, startEdit, submitEdit, voidConfirm, setVoidConfirm, voidSelected};
}
