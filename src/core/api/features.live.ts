import {requestPlatform} from './apiClient';

/**
 * Invoices, notifications and support tickets on the deployed Platform API.
 *
 * Routes and methods were confirmed on the deployed server (2026-11-20) with
 * read-only probes (GET → 401 unauthenticated, OPTIONS → 405 + Allow header):
 *   /invoices                      GET, POST
 *   /invoices/{id:guid}            GET, PATCH
 *   /invoices/{id:guid}/payments   POST
 *   /notifications                 GET
 *   /notifications/summary         GET
 *   /notifications/{id:guid}/read  PATCH
 *   /notifications/read-all        POST
 *   /support/tickets               GET, POST
 *   /support/tickets/summary       GET
 *   /support/tickets/{id:guid}     GET, PATCH
 *   /support/tickets/{id:guid}/messages POST
 * Swagger (/api/docs, /swagger/platform/swagger.json) documents routes and REQUEST
 * bodies only; every response is typed as plain "OK". So reads return `unknown` and
 * are normalized defensively in the feature module. Request bodies below were
 * verified against the published contract (snapshot: docs/swagger-platform.snapshot.json).
 */

const id = (value: string) => encodeURIComponent(value);
const query = (params: Record<string, string | number | undefined | null>) => {
  const q = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
  return q ? `?${q}` : '';
};

export interface RecordInvoicePaymentInput {
  amount: number;
  method: string;
  reference: string | null;
  /** Optional; must not be in the future on the server clock (omitted for "today"). */
  paid_at?: string;
  idempotency_key: string;
}
/** Swagger: UpdatePlatformSupportTicketRequest. To unassign send clear_assignee: true (not a null id). */
export interface SupportTicketPatch { status?: string; priority?: string; assigned_to_platform_user_id?: string; clear_assignee?: boolean }

export const invoicesApi = {
  list: (token: string, page = 1, perPage = 50) => requestPlatform<unknown>(`/invoices${query({page, per_page: perPage})}`, {accessToken: token}),
  get: (token: string, invoiceId: string) => requestPlatform<unknown>(`/invoices/${id(invoiceId)}`, {accessToken: token}),
  /** PATCH /invoices/{id} — UpdatePlatformInvoiceRequest; used to issue a draft: {"status":"issued"}. */
  update: (token: string, invoiceId: string, patch: {status?: string; amount?: number; due_at?: string; note?: string}) =>
    requestPlatform<unknown>(`/invoices/${id(invoiceId)}`, {method: 'PATCH', accessToken: token, body: JSON.stringify(patch)}),
  /** Flat CreatePlatformInvoiceRequest body — never wrapped in {"request": ...}. */
  create: (token: string, input: {tenant_id: string; amount: number; due_at?: string; period_start?: string; period_end?: string; note?: string; issue: boolean}) =>
    requestPlatform<unknown>('/invoices', {method: 'POST', accessToken: token, body: JSON.stringify(input)}),
  recordPayment: (token: string, invoiceId: string, input: RecordInvoicePaymentInput) =>
    // Swagger also declares an `Idempotency-Key` header on this endpoint; send the same key in both places.
    requestPlatform<unknown>(`/invoices/${id(invoiceId)}/payments`, {method: 'POST', accessToken: token, headers: {'Idempotency-Key': input.idempotency_key}, body: JSON.stringify(input)}),
};

/** GET /audit-logs?actor_id&action&from&to&q&page&per_page — Super Admin audit trail (read-only). */
export interface AuditLogFilters { q?: string; action?: string; actor_id?: string; from?: string; to?: string }
export const auditApi = {
  list: (token: string, page = 1, perPage = 50, filters: AuditLogFilters = {}) =>
    requestPlatform<unknown>(`/audit-logs${query({...filters, page, per_page: perPage})}`, {accessToken: token}),
};

/** GET/PUT /app-version/{platform} — agent app version policy (UpdateAgentAppVersionConfigRequest). */
export interface AppVersionConfigInput {
  latest_version: string; min_supported_version: string; store_url: string;
  title?: string | null; message?: string | null; android_in_app_update?: boolean;
  soft_force_days_remaining?: number | null; changelog?: string[] | null;
}
export const appVersionApi = {
  list: (token: string) => requestPlatform<unknown>('/app-version', {accessToken: token}),
  get: (token: string, platform: string) => requestPlatform<unknown>(`/app-version/${id(platform)}`, {accessToken: token}),
  update: (token: string, platform: string, input: AppVersionConfigInput) =>
    requestPlatform<unknown>(`/app-version/${id(platform)}`, {method: 'PUT', accessToken: token, body: JSON.stringify(input)}),
};

/** Tenant subscription detail/update and per-tenant stats (Platform / Tenants). */
export interface SubscriptionPatch { plan_id?: string; ends_at?: string; status?: string; note?: string | null }
export const tenantExtrasApi = {
  subscription: (token: string, tenantId: string) => requestPlatform<unknown>(`/tenants/${id(tenantId)}/subscription`, {accessToken: token}),
  updateSubscription: (token: string, tenantId: string, patch: SubscriptionPatch) =>
    requestPlatform<unknown>(`/tenants/${id(tenantId)}/subscription`, {method: 'PATCH', accessToken: token, body: JSON.stringify(patch)}),
  stats: (token: string, tenantId: string) => requestPlatform<unknown>(`/tenants/${id(tenantId)}/stats`, {accessToken: token}),
  /** GET /tenants/{id} and PATCH /tenants/{id} (UpdatePlatformTenantRequest: name, phone, timezone, billing_period_mode, status). */
  tenant: (token: string, tenantId: string) => requestPlatform<unknown>(`/tenants/${id(tenantId)}`, {accessToken: token}),
  updateTenant: (token: string, tenantId: string, patch: {name?: string; phone?: string; timezone?: string}) =>
    requestPlatform<unknown>(`/tenants/${id(tenantId)}`, {method: 'PATCH', accessToken: token, body: JSON.stringify(patch)}),
};

/** GET /stats/tenants?period=today|week|month|year|custom&from&to → {rows:[{label,from,to,new_tenants}]}. */
export const platformStatsApi = {
  tenants: (token: string, period: string, from?: string, to?: string) =>
    requestPlatform<unknown>(`/stats/tenants${query({period, from, to})}`, {accessToken: token}),
};

export const notificationsApi = {
  list: (token: string, page = 1, perPage = 30) => requestPlatform<unknown>(`/notifications${query({page, per_page: perPage})}`, {accessToken: token}),
  summary: (token: string) => requestPlatform<unknown>('/notifications/summary', {accessToken: token}),
  markRead: (token: string, notificationId: string) => requestPlatform<unknown>(`/notifications/${id(notificationId)}/read`, {method: 'PATCH', accessToken: token}),
  markAllRead: (token: string) => requestPlatform<unknown>('/notifications/read-all', {method: 'POST', accessToken: token}),
};

export const supportApi = {
  list: (token: string, page = 1, perPage = 50) => requestPlatform<unknown>(`/support/tickets${query({page, per_page: perPage})}`, {accessToken: token}),
  summary: (token: string) => requestPlatform<unknown>('/support/tickets/summary', {accessToken: token}),
  /** POST /support/tickets — CreatePlatformSupportTicketRequest {tenant_id, subject<=200, body, priority?}. */
  create: (token: string, input: {tenant_id: string; subject: string; body: string; priority?: string}) =>
    requestPlatform<unknown>('/support/tickets', {method: 'POST', accessToken: token, body: JSON.stringify(input)}),
  get: (token: string, ticketId: string) => requestPlatform<unknown>(`/support/tickets/${id(ticketId)}`, {accessToken: token}),
  update: (token: string, ticketId: string, patch: SupportTicketPatch) =>
    requestPlatform<unknown>(`/support/tickets/${id(ticketId)}`, {method: 'PATCH', accessToken: token, body: JSON.stringify(patch)}),
  reply: (token: string, ticketId: string, body: string) =>
    requestPlatform<unknown>(`/support/tickets/${id(ticketId)}/messages`, {method: 'POST', accessToken: token, body: JSON.stringify({body})}),
};
