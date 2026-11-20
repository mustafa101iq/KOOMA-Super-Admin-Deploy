import type {Announcement} from '../../../core/api/operations.live';
import {bool, isObj, num, pick, text, toList} from '../../../shared/api/normalize';

/**
 * Live shape (verified 2026-11-20): {id,title,body,status,all_tenants,tenant_ids[],
 * created_by_platform_user_id,created_by_name,published_at,created_at,updated_at} + meta paging.
 * There is no audience text and no recipient count in the response.
 */
export function normalizeAnnouncements(raw: unknown): Announcement[] {
  return toList(raw, 'announcements').filter(isObj).map((x, i) => {
    const ids = Array.isArray(x.tenant_ids) ? x.tenant_ids.length : null;
    const all = bool(x.all_tenants);
    const audience = text(pick(x, 'audience', 'target', 'segment'))
      || (all === true ? 'جميع الشركات' : ids !== null ? `${ids} شركة محددة` : '');
    const recipients = num(pick(x, 'recipients', 'recipients_count', 'recipient_count', 'sent_count'));
    return {
      id: text(pick(x, 'id', 'announcement_id')) || `announcement-${i}`,
      title: text(pick(x, 'title', 'subject')) || 'بدون عنوان',
      body: text(pick(x, 'body', 'message', 'content', 'text')),
      audience,
      status: text(pick(x, 'status', 'state')) || 'published',
      date: text(pick(x, 'published_at', 'date', 'created_at', 'sent_at')),
      recipients: recipients === null ? null : Math.max(0, Math.trunc(recipients)),
      author: text(pick(x, 'created_by_name', 'author_name')),
      allTenants: all,
      tenantIds: Array.isArray(x.tenant_ids) ? x.tenant_ids.map(text).filter(Boolean) : [],
    };
  });
}

export const announcementStatusLabel: Record<string, string> = {published: 'منشور', draft: 'مسودة', archived: 'مؤرشف', scheduled: 'مجدول'};
