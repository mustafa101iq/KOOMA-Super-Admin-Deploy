/**
 * Defensive readers for Platform API payloads whose DTOs are not published
 * (no Swagger). A shape mismatch must never crash a page: every helper
 * returns a safe default instead of throwing.
 */
export type Raw = Record<string, unknown>;
export const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);

/** First non-empty value among keys. */
export function pick(x: Raw | undefined, ...keys: string[]): unknown {
  if (!x) return undefined;
  for (const k of keys) { const v = x[k]; if (v !== undefined && v !== null && v !== '') return v; }
  return undefined;
}

export function text(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (isObj(v)) return text(v.name ?? v.title ?? v.label ?? v.username ?? v.id ?? '');
  return '';
}

export function num(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') { const n = Number(v.replace(/,/g, '')); return Number.isFinite(n) ? n : null; }
  if (isObj(v)) return num(v.amount ?? v.value);
  return null;
}

export function bool(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v;
  if (v === 1 || v === '1' || v === 'true') return true;
  if (v === 0 || v === '0' || v === 'false') return false;
  return null;
}

/** Accepts arrays or common wrappers ({items}, {data}, {results}, ...). */
export function toList(raw: unknown, ...extraKeys: string[]): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (isObj(raw)) {
    for (const key of [...extraKeys, 'items', 'data', 'results', 'rows', 'records', 'list']) {
      const v = raw[key];
      if (Array.isArray(v)) return v;
      if (isObj(v)) { const nested = toList(v); if (nested.length) return nested; }
    }
  }
  return [];
}

/** Unwraps a single object possibly nested under a key ({invoice:{...}}, {data:{...}}). */
export function toObject(raw: unknown, ...keys: string[]): Raw | null {
  if (!isObj(raw)) return null;
  for (const k of [...keys, 'data', 'item']) if (isObj(raw[k])) return raw[k] as Raw;
  return raw;
}

/** Lower-case snake form of a status-like value. */
export function code(v: unknown): string {
  return text(v).trim().toLowerCase().replace(/[\s-]+/g, '_');
}
