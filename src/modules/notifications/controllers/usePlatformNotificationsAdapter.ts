import {useMemo} from 'react';
import {useFeatureService} from '../../../shared/hooks/useFeatureService';
import {notificationsService} from '../services/notifications.service';
import {normalizeNotifications, normalizeUnreadCount} from '../models/notification.normalize';
import type {PlatformNotificationsAdapter} from '../models/notification';

/** Live adapter for the header notification center (current user's notifications only). */
export function usePlatformNotificationsAdapter(token: string): PlatformNotificationsAdapter {
  const api = useFeatureService(notificationsService, 'notifications', ['list', 'summary']);
  return useMemo<PlatformNotificationsAdapter>(() => ({
    list: async () => {
      const [raw, summary] = await Promise.all([
        api.list(token),
        // Summary is optional; the list alone is still useful.
        api.summary(token).then(normalizeUnreadCount).catch(() => null),
      ]);
      const items = normalizeNotifications(raw);
      return {items, unread_count: summary ?? (items.length ? items.filter(x => !x.read_at).length : null)};
    },
    markRead: async (id: string) => { await api.markRead(token, id); },
    markAllRead: async () => { await api.markAllRead(token); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [token]);
}
