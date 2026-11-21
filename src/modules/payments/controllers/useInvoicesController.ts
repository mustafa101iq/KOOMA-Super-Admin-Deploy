import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {invoicesService} from '../services/invoices.service';
import {invoiceTotals, normalizeInvoice, normalizeInvoices, type Invoice, type InvoiceStatus} from '../models/invoice.normalize';
import {collectPages} from '../../../shared/api/collectPages';
import {describeApiError, type ApiErrorView} from '../../../shared/api/errors';
import {PlatformApiError, validationFields} from '../../../core/api/apiClient';
import {toIsoLocalDate} from '../../../core/money';
import {blankInvoiceDraft, buildCreateInvoiceRequest, type InvoiceDraft} from '../models/invoice.request';

/** Backend payment-method vocabulary (FinanceConstants.PaymentMethods): cash, zain_cash, bank_card. */
export type PaymentMethod = 'cash' | 'zain_cash' | 'bank_card';
export const paymentMethodLabel: Record<PaymentMethod, string> = {cash: 'نقدي', zain_cash: 'زين كاش', bank_card: 'بطاقة مصرفية'};
/** paid_at must never be in the future: today → now; a past date → noon of that day. */
export function paidAtIso(date: string, now = new Date()): string {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return date >= today ? now.toISOString() : new Date(`${date}T12:00:00`).toISOString();
}
export interface PaymentDraft {amount: number | null; method: PaymentMethod; reference: string; paidAt: string; confirmed: boolean}

/** Swagger: CreatePlatformInvoicePaymentRequest.amount is integer<int32>, min 1. */
export const INT32_MAX = 2_147_483_647;
const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `pay-${Date.now()}-${Math.random().toString(16).slice(2)}`);

export function useInvoicesController({token, canRecord, canCreate = canRecord}: {token: string; canRecord: boolean; canCreate?: boolean}) {
  const api = useFeatureService(invoicesService, 'invoices', ['list', 'get']);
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
  const idempotency = useRef('');
  const [createDraft, setCreateDraft] = useState<InvoiceDraft | null>(null);
  const [createConfirm, setCreateConfirm] = useState(false);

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
  function close() { if (!busy) { setSelected(null); setDraft(null); } }

  function startPayment() {
    if (!selected || !canRecord) return;
    idempotency.current = newKey();
    setDraft({amount: selected.balance ?? selected.amount ?? null, method: 'cash', reference: '', paidAt: toIsoLocalDate(new Date()), confirmed: false});
    setFormError(''); setFields({});
  }

  async function submitPayment() {
    if (!selected || !draft || busy || !canRecord) return;
    if (!draft.amount || draft.amount <= 0 || !Number.isSafeInteger(draft.amount)) { setFormError('أدخلي مبلغاً صحيحاً أكبر من صفر بالدينار العراقي.'); return; }
    if (draft.amount > INT32_MAX) { setFormError('المبلغ أكبر من الحد الذي يقبله الخادم (2,147,483,647 د.ع).'); return; }
    if (selected.balance !== null && draft.amount > selected.balance && selected.balance > 0) { setFormError('المبلغ أكبر من الرصيد المتبقي على الفاتورة.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.paidAt)) { setFormError('اختاري تاريخ الدفع.'); return; }
    if (draft.paidAt > toIsoLocalDate(new Date())) { setFormError('تاريخ الدفع لا يمكن أن يكون في المستقبل.'); return; }
    if (!draft.confirmed) { setFormError('أكّدي استلام المبلغ فعلياً قبل التسجيل.'); return; }
    setBusy(true); setFormError(''); setFields({});
    try {
      await api.recordPayment(token, selected.id, {
        amount: draft.amount, method: draft.method, reference: draft.reference.trim() || null,
        paid_at: paidAtIso(draft.paidAt), idempotency_key: idempotency.current,
      });
      setNotice(`سُجّلت دفعة للفاتورة ${selected.number || selected.id} على الخادم.`);
      setDraft(null);
      setSelected(null);
      await load();
    } catch (e) {
      const view = describeApiError(e, 'تسجيل الدفعات');
      // A 5xx may still have stored the payment: re-read the invoice. Retrying keeps the same idempotency key, so it cannot double-charge.
      const serverFailure = e instanceof PlatformApiError && e.status >= 500;
      setFormError(`${view.title}: ${view.message}${serverFailure ? ' أُعيدت قراءة الفاتورة للتأكد هل سُجّلت الدفعة؛ إعادة المحاولة من نفس النافذة آمنة (نفس مفتاح منع التكرار).' : ''}`);
      if (e instanceof PlatformApiError) setFields(validationFields(e.details));
      if (serverFailure && selected) {
        try { const full = normalizeInvoice(await api.get(token, selected.id)); if (full) setSelected(prev => prev && prev.id === selected.id ? {...prev, ...full, tenantName: full.tenantName !== '—' ? full.tenantName : prev.tenantName} : prev); } catch { /* keep the original error */ }
      }
    } finally { setBusy(false); }
  }

  function openCreate() { if (!canCreate) return; setCreateDraft(blankInvoiceDraft(toIsoLocalDate(new Date()))); setCreateConfirm(false); setFormError(''); setFields({}); }
  function closeCreate() { if (!busy) { setCreateDraft(null); setCreateConfirm(false); } }

  /** POST /invoices with the flat CreatePlatformInvoiceRequest body (see invoice.request.ts). */
  async function submitCreate() {
    if (!createDraft || busy || !canCreate) return;
    const built = buildCreateInvoiceRequest(createDraft);
    if (!built.ok) { setFormError(built.message); setFields({[built.field]: [built.message]}); return; }
    if (!createConfirm) { setFormError('أكّدي إنشاء الفاتورة على الخادم أولاً.'); return; }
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
    selected, open, close, detailLoading, detailError, draft, setDraft, startPayment, submitPayment, busy, formError, fields, notice, setNotice,
    createDraft, setCreateDraft, createConfirm, setCreateConfirm, openCreate, closeCreate, submitCreate};
}
