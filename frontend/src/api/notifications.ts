import { http } from '@/utils/request'
import type { PageResult } from '@/types/api'
import type { NotificationDto, NotificationQuery } from '@/types/notification'

export const notificationsApi = {
  list: (query: NotificationQuery = {}) =>
    http.get<PageResult<NotificationDto>>('/notifications', {
      page: query.page,
      size: query.size,
      sort: query.sort,
      status: query.status,
    }),
  markRead: (id: string) => http.post<void>(`/notifications/${encodeURIComponent(id)}/read`),
  markAllRead: () => http.post<void>('/notifications/read-all'),
}
