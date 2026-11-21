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
  paid_at: string;
  idempotency_key: string;
}
/** Swagger: UpdatePlatformSupportTicketRequest. To unassign send clear_assignee: true (not a null id). */
export interface SupportTicketPatch { status?: string; priority?: string; assigned_to_platform_user_id?: string; clear_assignee?: boolean }

export const invoicesApi = {
  list: (token: string, page = 1, perPage = 50) => requestPlatform<unknown>(`/invoices${query({page, per_page: perPage})}`, {accessToken: token}),
  get: (token: string, invoiceId: string) => requestPlatform<unknown>(`/invoices/${id(invoiceId)}`, {accessToken: token}),
  /** Flat CreatePlatformInvoiceRequest body — never wrapped in {"request": ...}. */
  create: (token: string, input: {tenant_id: string; amount: number; due_at?: string; period_start?: string; period_end?: string; note?: string; issue: boolean}) =>
    requestPlatform<unknown>('/invoices', {method: 'POST', accessToken: token, body: JSON.stringify(input)}),
  recordPayment: (token: string, invoiceId: string, input: RecordInvoicePaymentInput) =>
    // Swagger also declares an `Idempotency-Key` header on this endpoint; send the same key in both places.
    requestPlatform<unknown>(`/invoices/${id(invoiceId)}/payments`, {method: 'POST', accessToken: token, headers: {'Idempotency-Key': input.idempotency_key}, body: JSON.stringify(input)}),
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
  get: (token: string, ticketId: string) => requestPlatform<unknown>(`/support/tickets/${id(ticketId)}`, {accessToken: token}),
  update: (token: string, ticketId: string, patch: SupportTicketPatch) =>
    requestPlatform<unknown>(`/support/tickets/${id(ticketId)}`, {method: 'PATCH', accessToken: token, body: JSON.stringify(patch)}),
  reply: (token: string, ticketId: string, body: string) =>
    requestPlatform<unknown>(`/support/tickets/${id(ticketId)}/messages`, {method: 'POST', accessToken: token, body: JSON.stringify({body})}),
};
