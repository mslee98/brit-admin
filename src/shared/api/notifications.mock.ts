import { ApiError, type PageResult } from '@/shared/api/types'
import { delay } from '@/shared/lib/utils'
import type { NotificationListItem } from '@/shared/types/notification'

let notifications: NotificationListItem[] = [
  {
    recipientNotificationId: 'n-1',
    isRead: false,
    readAt: null,
    createdAt: new Date(Date.now() - 15 * 60_000).toISOString(),
    event: {
      id: 'ev-1',
      eventType: 'USER_REGISTRATION_SUBMITTED',
      priority: 'NORMAL',
      title: '가입 승인 요청',
      message: '신규 사용자 가입 승인을 대기 중이에요.',
      referenceType: 'USER',
      referenceId: 'user-4',
      actionPath: '/admin/users/user-4/approval',
      occurredAt: new Date(Date.now() - 15 * 60_000).toISOString(),
    },
  },
  {
    recipientNotificationId: 'n-2',
    isRead: true,
    readAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(),
    createdAt: new Date(Date.now() - 3 * 60 * 60_000).toISOString(),
    event: {
      id: 'ev-2',
      eventType: 'USER_REGISTRATION_SUBMITTED',
      priority: 'NORMAL',
      title: '가입 승인 요청',
      message: '다른 가입 건이 처리됐어요.',
      referenceType: 'USER',
      referenceId: 'user-7',
      actionPath: '/admin/users/user-7/approval',
      occurredAt: new Date(Date.now() - 3 * 60 * 60_000).toISOString(),
    },
  },
]

function pageResult<T>(items: T[], page: number, size: number): PageResult<T> {
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / size) || 1)
  const start = (page - 1) * size
  return {
    items: items.slice(start, start + size),
    pagination: { page, size, totalItems, totalPages },
  }
}

export const notificationsMockApi = {
  async list(page = 1, size = 20): Promise<PageResult<NotificationListItem>> {
    await delay()
    return pageResult(notifications, page, size)
  },

  async unreadCount(): Promise<{ count: number }> {
    await delay(100)
    return { count: notifications.filter((n) => !n.isRead).length }
  },

  async markRead(recipientNotificationId: string): Promise<void> {
    await delay(100)
    const idx = notifications.findIndex(
      (n) => n.recipientNotificationId === recipientNotificationId,
    )
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'UNKNOWN',
        message: '알림을 찾을 수 없어요.',
      })
    }
    notifications[idx] = {
      ...notifications[idx],
      isRead: true,
      readAt: new Date().toISOString(),
    }
  },

  async markAllRead(): Promise<void> {
    await delay(100)
    const now = new Date().toISOString()
    notifications = notifications.map((n) =>
      n.isRead ? n : { ...n, isRead: true, readAt: now },
    )
  },
}
