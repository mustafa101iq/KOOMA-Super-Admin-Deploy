import type { PlatformPlan } from './api/platform.types';

/** Temporary local preview storage, never treated as server truth. */
export const catalogKey = 'kooma.preview.plans.v6';
export function getSavedPlan(id: string): PlatformPlan | undefined {
  try {
    if (typeof sessionStorage === 'undefined') return undefined;
    const raw = sessionStorage.getItem(catalogKey);
    if (!raw) return undefined;
    const values: unknown = JSON.parse(raw);
    return Array.isArray(values) ? (values as PlatformPlan[]).find(p => p.id === id) : undefined;
  } catch { return undefined; }
}
