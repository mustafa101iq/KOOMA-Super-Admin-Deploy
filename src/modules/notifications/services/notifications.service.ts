import {notificationsApi} from '../../../core/api/features.live';
export const notificationsService = {list: notificationsApi.list, summary: notificationsApi.summary, markRead: notificationsApi.markRead, markAllRead: notificationsApi.markAllRead};
