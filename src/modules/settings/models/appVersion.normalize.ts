import {bool, isObj, num, pick, text, toList, type Raw} from '../../../shared/api/normalize';

/** Agent app version policy per platform (GET /app-version, GET/PUT /app-version/{platform}). */
export interface AppVersionConfig {
  platform: string; latestVersion: string; minSupportedVersion: string; storeUrl: string;
  title: string; message: string; androidInAppUpdate: boolean; softForceDaysRemaining: number | null;
  changelog: string[]; updatedAt: string;
}

function one(x: Raw, platform = ''): AppVersionConfig {
  const changelog = Array.isArray(x.changelog) ? x.changelog.map(text).filter(Boolean) : [];
  return {
    platform: text(pick(x, 'platform', 'os', 'name')) || platform,
    latestVersion: text(pick(x, 'latest_version', 'latest')),
    minSupportedVersion: text(pick(x, 'min_supported_version', 'minimum_version', 'min_version')),
    storeUrl: text(pick(x, 'store_url', 'url')),
    title: text(pick(x, 'title')), message: text(pick(x, 'message')),
    androidInAppUpdate: bool(pick(x, 'android_in_app_update')) === true,
    softForceDaysRemaining: num(pick(x, 'soft_force_days_remaining')),
    changelog, updatedAt: text(pick(x, 'updated_at')),
  };
}

/** Accepts an array, a wrapper ({items}) or a map keyed by platform ({android:{...}, ios:{...}}). */
export function normalizeAppVersions(raw: unknown): AppVersionConfig[] {
  const list = toList(raw, 'platforms', 'versions');
  if (list.length) return list.filter(isObj).map(x => one(x));
  if (isObj(raw)) {
    if (text(pick(raw, 'latest_version'))) return [one(raw)];
    return Object.entries(raw).filter(([, v]) => isObj(v)).map(([k, v]) => one(v as Raw, k));
  }
  return [];
}

export interface AppVersionDraft {latest: string; min: string; storeUrl: string; title: string; message: string; inApp: boolean; softDays: number | null; changelog: string}
export const draftFrom = (c: AppVersionConfig): AppVersionDraft => ({latest: c.latestVersion, min: c.minSupportedVersion, storeUrl: c.storeUrl, title: c.title, message: c.message, inApp: c.androidInAppUpdate, softDays: c.softForceDaysRemaining, changelog: c.changelog.join('\n')});

const VERSION = /^\d+(\.\d+){0,3}([-+][\w.]+)?$/;
const cmp = (a: string, b: string) => { const x = a.split(/[.-]/).map(Number), y = b.split(/[.-]/).map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };

/** Builds UpdateAgentAppVersionConfigRequest; validates the documented limits. */
export function buildAppVersionRequest(d: AppVersionDraft): {ok: true; request: Record<string, unknown>} | {ok: false; message: string} {
  const latest = d.latest.trim(), min = d.min.trim(), url = d.storeUrl.trim();
  if (!VERSION.test(latest) || latest.length > 32) return {ok: false, message: 'رقم الإصدار الأحدث غير صالح (مثل 1.4.2).'};
  if (!VERSION.test(min) || min.length > 32) return {ok: false, message: 'أقل إصدار مدعوم غير صالح (مثل 1.2.0).'};
  if (cmp(min, latest) > 0) return {ok: false, message: 'أقل إصدار مدعوم لا يمكن أن يكون أحدث من الإصدار الأحدث.'};
  if (!/^https?:\/\/\S+$/.test(url) || url.length > 500) return {ok: false, message: 'رابط المتجر يجب أن يبدأ بـ https:// (حتى 500 حرف).'};
  if (d.title.length > 200 || d.message.length > 2000) return {ok: false, message: 'العنوان حتى 200 حرف والرسالة حتى 2,000 حرف.'};
  if (d.softDays !== null && (d.softDays < 0 || d.softDays > 365)) return {ok: false, message: 'أيام الإجبار المرن من 0 إلى 365.'};
  const changelog = d.changelog.split('\n').map(s => s.trim()).filter(Boolean);
  return {ok: true, request: {latest_version: latest, min_supported_version: min, store_url: url, title: d.title.trim() || null, message: d.message.trim() || null,
    android_in_app_update: d.inApp, soft_force_days_remaining: d.softDays, changelog: changelog.length ? changelog : null}};
}
