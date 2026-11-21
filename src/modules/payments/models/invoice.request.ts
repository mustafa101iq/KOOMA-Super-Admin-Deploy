/**
 * POST /api/v1/platform/invoices — Swagger `CreatePlatformInvoiceRequest` (additionalProperties: false):
 *   {tenant_id: uuid (required), amount: int32 1..2147483647, due_at?: date, period_start?: date,
 *    period_end?: date, note?: string<=500, issue: boolean}
 * The body is FLAT. Wrapping it as {"request": {...}} (as Swagger UI's editor suggests) makes the
 * server see no amount → 422 "The field Amount must be between 1 and 2147483647".
 */
export interface CreateInvoiceRequest {
  tenant_id: string;
  amount: number;
  due_at?: string;
  period_start?: string;
  period_end?: string;
  note?: string;
  issue: boolean;
}

export interface InvoiceDraft {
  tenantId: string;
  amount: number | null;
  dueAt: string;
  periodStart: string;
  periodEnd: string;
  note: string;
  issue: boolean;
}

export const INT32_MAX = 2147483647;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const blankInvoiceDraft = (today: string): InvoiceDraft => ({tenantId: '', amount: null, dueAt: today, periodStart: '', periodEnd: '', note: '', issue: true});

export type BuildResult = {ok: true; request: CreateInvoiceRequest} | {ok: false; field: string; message: string};

export function buildCreateInvoiceRequest(d: InvoiceDraft): BuildResult {
  if (!UUID.test(d.tenantId.trim())) return {ok: false, field: 'tenant_id', message: 'اختاري الشركة.'};
  if (d.amount === null || !Number.isSafeInteger(d.amount) || d.amount < 1 || d.amount > INT32_MAX)
    return {ok: false, field: 'amount', message: `المبلغ يجب أن يكون عدداً صحيحاً من 1 إلى ${INT32_MAX.toLocaleString('en-US')} د.ع.`};
  for (const [field, value, label] of [['due_at', d.dueAt, 'تاريخ الاستحقاق'], ['period_start', d.periodStart, 'بداية الفترة'], ['period_end', d.periodEnd, 'نهاية الفترة']] as const)
    if (value && !DATE.test(value)) return {ok: false, field, message: `${label} غير صالح.`};
  if (d.periodStart && d.periodEnd && d.periodEnd < d.periodStart) return {ok: false, field: 'period_end', message: 'نهاية الفترة يجب أن تكون بعد بدايتها.'};
  const note = d.note.trim();
  if (note.length > 500) return {ok: false, field: 'note', message: 'الملاحظة بحد أقصى 500 حرف.'};
  const request: CreateInvoiceRequest = {tenant_id: d.tenantId.trim(), amount: d.amount, issue: d.issue};
  if (d.dueAt) request.due_at = d.dueAt;
  if (d.periodStart) request.period_start = d.periodStart;
  if (d.periodEnd) request.period_end = d.periodEnd;
  if (note) request.note = note;
  return {ok: true, request};
}
