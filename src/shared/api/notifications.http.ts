import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type { NotificationListItem } from '@/shared/types/notification'

export const notificationsHttpApi = {
  list(page = 1, size = 20) {
    return httpRequest<PageResult<NotificationListItem>>(
      `/admin/notifications?page=${page}&size=${size}`,
    )
  },

  unreadCount() {
    return httpRequest<{ count: number }>('/admin/notifications/unread-count')
  },

  markRead(recipientNotificationId: string) {
    return httpRequest<void>(
      `/admin/notifications/${recipientNotificationId}/read`,
      { method: 'PATCH', empty: true },
    )
  },

  markAllRead() {
    return httpRequest<void>('/admin/notifications/read-all', {
      method: 'PATCH',
      empty: true,
    })
  },
}
