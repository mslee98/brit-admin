export type NotificationReferenceType =
  | 'USER'
  | 'USER_APPROVAL_REVIEW'
  | 'TRADE_REQUEST'
  | 'TRADE'
  | 'SELL_ORDER'
  | 'PARTNER_LINK_SESSION'
  | 'PARTNER_EXCHANGE'
  | string

export type NotificationListItem = {
  recipientNotificationId: string
  isRead: boolean
  readAt: string | null
  createdAt: string
  /** 수신자 행 payload (API). partnerId 등 */
  payload?: Record<string, unknown>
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
