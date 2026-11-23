/** POST /support/tickets — CreatePlatformSupportTicketRequest {tenant_id (uuid), subject (1..200), body (>=1), priority?}. */
import type {TicketPriorityLevel} from './ticket.normalize';

export interface TicketCreateDraft { tenantId: string; subject: string; body: string; priority: TicketPriorityLevel }
export const blankTicketDraft = (): TicketCreateDraft => ({tenantId: '', subject: '', body: '', priority: 'normal'});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildCreateTicketRequest(d: TicketCreateDraft):
  {ok: true; request: {tenant_id: string; subject: string; body: string; priority: string}} | {ok: false; field: string; message: string} {
  if (!UUID.test(d.tenantId.trim())) return {ok: false, field: 'tenant_id', message: 'اختر الشركة.'};
  const subject = d.subject.trim(), body = d.body.trim();
  if (subject.length < 3 || subject.length > 200) return {ok: false, field: 'subject', message: 'العنوان من 3 إلى 200 حرف.'};
  if (body.length < 2) return {ok: false, field: 'body', message: 'اكتب نص التذكرة.'};
  if (body.length > 4000) return {ok: false, field: 'body', message: 'النص طويل جداً (الحد 4,000 حرف).'};
  return {ok: true, request: {tenant_id: d.tenantId.trim(), subject, body, priority: d.priority}};
}
