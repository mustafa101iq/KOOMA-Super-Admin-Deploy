import {pick, text, toObject} from '../../../shared/api/normalize';
import {toLatinDigits} from '../../../shared/format/format';

/** Company identity fields editable from the platform (PATCH /tenants/{id}). Status changes stay in suspend/activate. */
export interface TenantIdentity { name: string; phone: string; timezone: string }
export const TIMEZONES = ['Asia/Baghdad', 'Asia/Kuwait', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Amman', 'Europe/Istanbul', 'UTC'];

export function normalizeTenantIdentity(raw: unknown): TenantIdentity | null {
  const x = toObject(raw, 'tenant');
  if (!x) return null;
  return {name: text(pick(x, 'name')), phone: text(pick(x, 'phone')), timezone: text(pick(x, 'timezone')) || 'Asia/Baghdad'};
}

/** Only changed fields; validates before anything is sent. */
export function buildTenantPatch(d: TenantIdentity, original: TenantIdentity): {ok: true; patch: Partial<TenantIdentity>} | {ok: false; field: string; message: string} {
  const patch: Partial<TenantIdentity> = {};
  const name = d.name.trim().replace(/\s+/g, ' ');
  if (name !== original.name) {
    if (name.length < 3 || name.length > 120) return {ok: false, field: 'name', message: 'اسم الشركة من 3 إلى 120 حرفاً.'};
    patch.name = name;
  }
  const phone = toLatinDigits(d.phone).replace(/\D/g, '');
  if (phone !== original.phone) {
    if (!/^0\d{9,13}$/.test(phone)) return {ok: false, field: 'phone', message: 'رقم الهاتف يبدأ بـ 0 ومن 10 إلى 14 رقماً (مثل 07701234567).'};
    patch.phone = phone;
  }
  if (d.timezone && d.timezone !== original.timezone) patch.timezone = d.timezone;
  if (!Object.keys(patch).length) return {ok: false, field: '', message: 'لم تغيّر أي حقل.'};
  return {ok: true, patch};
}
