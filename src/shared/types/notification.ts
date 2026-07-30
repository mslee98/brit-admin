export type NotificationReferenceType = 'USER' | 'USER_APPROVAL_REVIEW'

export type NotificationListItem = {
  recipientNotificationId: string
  isRead: boolean
  readAt: string | null
  createdAt: string
  event: {
    id: string
    eventType: string
    priority: string
    title: string
    message: string
    referenceType: NotificationReferenceType
    referenceId: string
    actionPath: string | null
    occurredAt: string
  }
}
