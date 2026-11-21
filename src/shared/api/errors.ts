import {PlatformApiError} from '../../core/api/apiClient';

export type ApiErrorKind = 'unavailable' | 'forbidden' | 'unauthenticated' | 'validation' | 'conflict' | 'network' | 'other';
export interface ApiErrorView { kind: ApiErrorKind; title: string; message: string; status?: number }

/** Maps Platform API failures to clear Arabic messages (404/401/403/409/422/network). */
export function describeApiError(error: unknown, feature = 'هذه الخدمة'): ApiErrorView {
  if (error instanceof PlatformApiError) {
    const status = error.status;
    if (status === 404 || error.code === 'endpoint_unavailable' || error.code === 'not_found') {
      return {kind: 'unavailable', status, title: 'الخدمة غير متاحة في الخادم بعد', message: `${feature} غير منشورة على Backend الحالي (HTTP 404). راجعي docs/BACKEND-GAPS.md.`};
    }
    if (status === 401) return {kind: 'unauthenticated', status, title: 'انتهت الجلسة', message: 'سجّلي الدخول مرة أخرى ثم أعيدي المحاولة.'};
    if (status === 403) return {kind: 'forbidden', status, title: 'لا تملكين صلاحية', message: `الحساب الحالي لا يملك صلاحية الوصول إلى ${feature}. ${error.message && !/HTTP/.test(error.message) ? error.message : ''}`.trim()};
    if (status === 409) return {kind: 'conflict', status, title: 'تعارض في البيانات', message: error.message || 'تغيّرت البيانات على الخادم؛ حدّثي الصفحة ثم أعيدي المحاولة.'};
    if (status === 422 || status === 400) return {kind: 'validation', status, title: 'بيانات غير مقبولة', message: error.message || 'راجعي الحقول المطلوبة.'};
    if (status === 0) return {kind: 'network', status, title: 'تعذر الاتصال', message: error.message};
    if (status >= 500) return {kind: 'other', status, title: `خطأ داخلي في الخادم (HTTP ${status})`, message: `تعطّل الخادم أثناء تنفيذ الطلب (${error.code || 'server_error'}): ${error.message || 'بدون تفاصيل'}. المشكلة في Backend وليست في البيانات المدخلة؛ راجعي سجل الخادم.`};
    return {kind: 'other', status, title: 'تعذر إكمال الطلب', message: `${error.message || 'خطأ غير معروف'} (HTTP ${status})`};
  }
  return {kind: 'other', title: 'تعذر إكمال الطلب', message: error instanceof Error ? error.message : 'خطأ غير متوقع'};
}
