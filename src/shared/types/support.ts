export type SupportConversationStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'WAITING_USER'
  | 'WAITING_OPS'
  | 'ESCALATED'
  | 'CLOSED'

export type SupportOpsStatus =
  | 'QUEUED'
  | 'IN_PROGRESS'
  | 'WAITING_EXTERNAL'
  | 'ON_HOLD'
  | 'DONE'

export type SupportEscalatedTo =
  | 'DISPUTE'
  | 'REVIEW'
  | 'INVESTIGATION'
  | 'RECOVERY'

export type SupportMessageAuthorType = 'USER' | 'ADMIN' | 'SYSTEM'

export type AdminSupportConversation = {
  id: string
  userId: string
  status: SupportConversationStatus
  opsStatus: SupportOpsStatus
  topic: string | null
  leafId: string | null
  tradeId: string | null
  source: string | null
  assigneeAdminId: string | null
  escalatedDisputeId: string | null
  escalatedTo: SupportEscalatedTo | null
  canChat: boolean
  lastMessageAt: string
  createdAt: string
  closedAt: string | null
  userLoginId: string | null
  userNickname: string | null
}

export type AdminSupportMessage = {
  id: string
  authorType: SupportMessageAuthorType
  authorId: string | null
  isInternal: boolean
  body: string
  createdAt: string
}

export type SupportSearchParams = {
  status?: SupportConversationStatus
  topic?: string
  assignee?: 'me' | string
  unassigned?: boolean
  hasTrade?: boolean
  page?: number
  size?: number
}

export type AssignSupportBody = {
  adminUserId?: string
}

export type SendSupportMessageBody = {
  body: string
  isInternal?: boolean
}

export type EscalateSupportBody = {
  target: SupportEscalatedTo
  disputeId?: string
}
