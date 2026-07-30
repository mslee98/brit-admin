/** Admin-only chat domain (not yet in brit-api) */

export type ConversationStatus = 'open' | 'pending' | 'done'

export type MessageSender = 'customer' | 'agent' | 'system'

export type Message = {
  id: string
  conversationId: string
  sender: MessageSender
  body: string
  createdAt: string
}

export type Conversation = {
  id: string
  customerId: string
  subject: string
  status: ConversationStatus
  assigneeId: string | null
  unreadCount: number
  tagIds: string[]
  lastMessageAt: string
  lastMessagePreview: string
}
