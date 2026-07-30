import { useMockApi } from '@/shared/api/types'
import { notificationsHttpApi } from '@/shared/api/notifications.http'
import { notificationsMockApi } from '@/shared/api/notifications.mock'

const impl = () => (useMockApi() ? notificationsMockApi : notificationsHttpApi)

export const notificationsApi = {
  list: (page?: number, size?: number) => impl().list(page, size),
  unreadCount: () => impl().unreadCount(),
  markRead: (id: string) => impl().markRead(id),
  markAllRead: () => impl().markAllRead(),
}
