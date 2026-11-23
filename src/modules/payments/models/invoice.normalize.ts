import {bool, code, isObj, num, pick, text, toList, toObject, type Raw} from '../../../shared/api/normalize';

export type InvoiceStatus = 'paid' | 'pending' | 'partial' | 'overdue' | 'cancelled' | 'draft' | 'unknown';
export interface InvoicePayment { id: string; amount: number | null; method: string; reference: string; paidAt: string; status: string }
export interface Invoice {
  id: string; number: string;
  tenantId: string; tenantName: string;
  planId: string; planName: string; period: string; periodStart: string; periodEnd: string; note: string;
  amount: number | null; paidAmount: number | null; balance: number | null; currency: string;
  status: InvoiceStatus; rawStatus: string;
  issuedAt: string; dueAt: string; paidAt: string;
  payments: InvoicePayment[];
}

export const invoiceStatusLabel: Record<InvoiceStatus, string> = {
  paid: 'مسددة', pending: 'بانتظار السداد', partial: 'مسددة جزئياً', overdue: 'متأخرة', cancelled: 'ملغاة', draft: 'مسودة', unknown: 'غير معروفة',
};

const STATUS: Record<string, InvoiceStatus> = {
  paid: 'paid', settled: 'paid', completed: 'paid', closed: 'paid',
  pending: 'pending', unpaid: 'pending', issued: 'pending', open: 'pending', due: 'pending', awaiting_payment: 'pending', sent: 'pending',
  partial: 'partial', partially_paid: 'partial', part_paid: 'partial',
  overdue: 'overdue', past_due: 'overdue', late: 'overdue',
  cancelled: 'cancelled', canceled: 'cancelled', void: 'cancelled', voided: 'cancelled', refunded: 'cancelled',
  draft: 'draft',
};

function payment(x: Raw, i: number): InvoicePayment {
  return {
    id: text(pick(x, 'id', 'payment_id')) || `payment-${i}`,
    amount: num(pick(x, 'amount', 'paid_amount', 'value')),
    method: text(pick(x, 'method', 'payment_method', 'channel')),
    reference: text(pick(x, 'reference', 'reference_number', 'transaction_id')),
    paidAt: text(pick(x, 'paid_at', 'created_at', 'date')),
    status: text(pick(x, 'status')),
  };
}

export function normalizeInvoice(raw: unknown, i = 0, now = Date.now()): Invoice | null {
  const x = toObject(raw, 'invoice');
  if (!x) return null;
  const tenant = isObj(x.tenant) ? x.tenant : isObj(x.company) ? x.company : undefined;
  const plan = isObj(x.plan) ? x.plan : undefined;
  const amount = num(pick(x, 'amount', 'total', 'total_amount', 'amount_iqd', 'grand_total'));
  const payments = toList(pick(x, 'payments', 'transactions') ?? []).filter(isObj).map(payment);
  const paidFromList = payments.length ? payments.reduce((s, p) => s + (p.amount ?? 0), 0) : null;
  const paidAmount = num(pick(x, 'paid_amount', 'amount_paid', 'paid_total', 'paid')) ?? paidFromList;
  const balanceRaw = num(pick(x, 'balance', 'balance_due', 'amount_due', 'remaining', 'outstanding'));
  const balance = balanceRaw ?? (amount !== null ? Math.max(0, amount - (paidAmount ?? 0)) : null);
  const rawStatus = code(pick(x, 'status', 'state', 'payment_status'));
  let status: InvoiceStatus = STATUS[rawStatus] ?? (rawStatus ? 'unknown' : 'pending');
  if (bool(pick(x, 'is_paid', 'paid_flag')) === true) status = 'paid';
  const dueAt = text(pick(x, 'due_at', 'due_date', 'due'));
  if (status === 'pending' && dueAt) { const due = new Date(dueAt).getTime(); if (Number.isFinite(due) && due < now) status = 'overdue'; }
  const start = text(pick(x, 'period_start', 'starts_at', 'from')), end = text(pick(x, 'period_end', 'ends_at', 'to'));
  return {
    id: text(pick(x, 'id', 'invoice_id')) || `invoice-${i}`,
    number: text(pick(x, 'number', 'invoice_number', 'reference', 'code', 'serial')),
    tenantId: text(pick(x, 'tenant_id', 'company_id')) || text(tenant?.id),
    tenantName: text(pick(x, 'tenant_name', 'company_name')) || text(tenant?.name) || '—',
    planId: text(pick(x, 'plan_id')) || text(plan?.id),
    planName: text(pick(x, 'plan_name')) || text(plan?.name) || text(pick(x, 'plan_id')),
    period: text(pick(x, 'period', 'billing_period')) || (start || end ? `${start.slice(0, 10)} → ${end.slice(0, 10)}` : ''),
    periodStart: start, periodEnd: end, note: text(pick(x, 'note', 'notes')),
    amount, paidAmount, balance,
    currency: text(pick(x, 'currency')) || 'IQD',
    status, rawStatus,
    issuedAt: text(pick(x, 'issued_at', 'issue_date', 'created_at', 'date')),
    dueAt,
    paidAt: text(pick(x, 'paid_at', 'settled_at')),
    payments,
  };
}

export function normalizeInvoices(raw: unknown, now = Date.now()): Invoice[] {
  return toList(raw, 'invoices').map((x, i) => normalizeInvoice(x, i, now)).filter((x): x is Invoice => x !== null);
}

export interface InvoiceTotals { count: number; paid: number; outstanding: number; overdue: number; overdueAmount: number }
export function invoiceTotals(list: Invoice[]): InvoiceTotals {
  return list.reduce<InvoiceTotals>((t, x) => {
    if (x.status === 'cancelled' || x.status === 'draft') return {...t, count: t.count + 1};
    const paid = x.status === 'paid' ? (x.paidAmount ?? x.amount ?? 0) : (x.paidAmount ?? 0);
    const outstanding = x.status === 'paid' ? 0 : (x.balance ?? 0);
    return {
      count: t.count + 1,
      paid: t.paid + paid,
      outstanding: t.outstanding + outstanding,
      overdue: t.overdue + (x.status === 'overdue' ? 1 : 0),
      overdueAmount: t.overdueAmount + (x.status === 'overdue' ? outstanding : 0),
    };
  }, {count: 0, paid: 0, outstanding: 0, overdue: 0, overdueAmount: 0});
}
