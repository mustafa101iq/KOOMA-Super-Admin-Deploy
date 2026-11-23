import {code, isObj, pick, text, toList, type Raw} from '../../../shared/api/normalize';

/**
 * GET /audit-logs — Swagger documents the route and query only (no response schema).
 * Normalized defensively; any shape mismatch yields empty/neutral fields, never a crash.
 */
export interface AuditLog {
  id: string; at: string;
  actor: string; actorId: string; actorType: string;
  action: string; actionCode: string;
  target: string; targetType: string; targetId: string;
  result: 'success' | 'failure' | 'unknown'; ip: string; detail: string | null;
}

const RESULT: Record<string, AuditLog['result']> = {success: 'success', succeeded: 'success', ok: 'success', allowed: 'success', true: 'success',
  failure: 'failure', failed: 'failure', error: 'failure', denied: 'failure', rejected: 'failure', forbidden: 'failure', false: 'failure'};

function detailText(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string') return v;
  try { const s = JSON.stringify(v); return s.length > 400 ? `${s.slice(0, 400)}…` : s; } catch { return null; }
}

export function normalizeAuditLogs(raw: unknown): AuditLog[] {
  return toList(raw, 'logs', 'audit_logs').filter(isObj).map((x: Raw, i) => {
    const actor = isObj(x.actor) ? x.actor : isObj(x.user) ? x.user : undefined;
    const target = isObj(x.target) ? x.target : isObj(x.subject) ? x.subject : undefined;
    const actionCode = text(pick(x, 'action', 'event', 'type'));
    return {
      id: text(pick(x, 'id', 'log_id')) || `audit-${i}`,
      at: text(pick(x, 'occurred_at', 'created_at', 'timestamp', 'at', 'date')),
      actor: text(pick(x, 'actor_name', 'user_name', 'performed_by')) || text(actor?.name ?? actor?.username) || 'غير معروف',
      actorId: text(pick(x, 'actor_id', 'user_id')) || text(actor?.id),
      actorType: text(pick(x, 'actor_type')),
      action: text(pick(x, 'title', 'action_label', 'description')) || actionCode || 'عملية',
      actionCode,
      target: text(pick(x, 'target_name', 'subject_name', 'tenant_name')) || text(target?.name ?? target?.title) || '',
      targetType: text(pick(x, 'target_type', 'subject_type', 'entity_type')) || text(target?.type),
      targetId: text(pick(x, 'target_id', 'subject_id', 'entity_id')) || text(target?.id),
      result: RESULT[code(pick(x, 'result', 'outcome', 'status', 'success'))] ?? 'unknown',
      ip: text(pick(x, 'ip', 'ip_address', 'remote_ip')),
      detail: detailText(pick(x, 'details', 'detail', 'meta', 'metadata', 'changes', 'subtitle')),
    };
  });
}
