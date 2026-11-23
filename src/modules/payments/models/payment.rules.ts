/**
 * Invoice payment rules (backend commit a568ef8):
 * - payable only when the RAW server status is `issued` or `partially_paid`
 *   (an issued invoice past its due date is still payable);
 * - `draft` must be issued first (PATCH /invoices/{id} {"status":"issued"});
 * - same Idempotency-Key + same body → same payment (safe retry); same key + different
 *   body → 409 idempotency_conflict, so a changed body needs a new key.
 */
import {PlatformApiError} from '../../../core/api/apiClient';

export const PAYABLE_STATUSES = ['issued', 'partially_paid'] as const;
export const isPayable = (rawStatus: string) => (PAYABLE_STATUSES as readonly string[]).includes(rawStatus);
export const isIssuable = (rawStatus: string) => rawStatus === 'draft';

export type PaymentMethod = 'cash' | 'zain_cash' | 'bank_card' | 'transfer' | 'other';
export const paymentMethodLabel: Record<PaymentMethod, string> = {cash: 'نقدي', zain_cash: 'زين كاش', bank_card: 'بطاقة مصرفية', transfer: 'تحويل مصرفي', other: 'أخرى'};

export interface PaymentBody {amount: number; method: PaymentMethod; reference: string | null; paid_at?: string; idempotency_key: string}

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * paid_at must never be in the future on the SERVER clock. For today we omit it (the
 * server stamps its own time, avoiding client clock skew); a past day is sent as noon local.
 */
export function paidAtFor(date: string, now = new Date()): string | undefined {
  return date >= localDay(now) ? undefined : new Date(`${date}T12:00:00`).toISOString();
}

/** Signature of the parts of the body that must not change under one idempotency key. */
export const bodySignature = (b: Omit<PaymentBody, 'idempotency_key'>) => JSON.stringify([b.amount, b.method, b.reference, b.paid_at ?? null]);

/**
 * Keeps one key per body: reuse it for a pure retry, rotate it when the body changed
 * after an attempt (otherwise the server answers 409 idempotency_conflict).
 */
export class IdempotencyKeys {
  private key = '';
  private signature: string | null = null;
  constructor(private readonly newKey: () => string) {}
  reset() { this.key = this.newKey(); this.signature = null; }
  keyFor(signature: string): string {
    if (!this.key || (this.signature !== null && this.signature !== signature)) this.key = this.newKey();
    this.signature = signature;
    return this.key;
  }
  /** After an idempotency_conflict the next attempt must use a fresh key. */
  rotate() { this.key = this.newKey(); this.signature = null; }
}

export type PaymentErrorAction = 'none' | 'reload' | 'rotate-key' | 'issue-first';
export interface PaymentErrorView {message: string; action: PaymentErrorAction}

const sar = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? `${Math.trunc(n).toLocaleString('en-US')} د.ع` : null);

/** Maps the payment endpoint's error.code values to Arabic messages and a follow-up action. */
export function describePaymentError(e: unknown): PaymentErrorView | null {
  if (!(e instanceof PlatformApiError)) return null;
  const details = (e.details && typeof e.details === 'object' ? e.details : {}) as Record<string, unknown>;
  switch (e.code) {
    case 'invoice_not_payable': return {message: 'الفاتورة ليست مُصدرة بعد. أصدر الفاتورة أولاً ثم سجّل الدفعة.', action: 'issue-first'};
    case 'invoice_already_paid': return {message: 'هذه الفاتورة مسددة بالكامل؛ لا يمكن تسجيل دفعة إضافية.', action: 'reload'};
    case 'invoice_cancelled': return {message: 'هذه الفاتورة ملغاة؛ لا يمكن تسجيل دفعات عليها.', action: 'reload'};
    case 'amount_exceeds_balance': {
      const remaining = sar(details.remaining_balance);
      return {message: `المبلغ أكبر من الرصيد المتبقي${remaining ? ` (${remaining})` : ''}. أدخل مبلغاً أقل أو يساويه.`, action: 'reload'};
    }
    case 'idempotency_conflict': return {message: 'تغيّرت بيانات الدفعة بعد محاولة سابقة. أُنشئ مفتاح جديد؛ راجع البيانات واضغط التأكيد مرة أخرى.', action: 'rotate-key'};
    case 'invalid_payment_method': return {message: 'طريقة الدفع غير مقبولة على الخادم. اختر نقدي أو زين كاش أو بطاقة مصرفية.', action: 'none'};
    case 'forbidden': return {message: 'حسابك لا يملك صلاحية تسجيل الدفعات (managePlatformBilling).', action: 'none'};
    case 'validation_error': return {message: e.message || 'بيانات الدفعة غير مقبولة.', action: 'none'};
    default: return e.status === 403 ? {message: 'حسابك لا يملك صلاحية تسجيل الدفعات (managePlatformBilling).', action: 'none'} : null;
  }
}
