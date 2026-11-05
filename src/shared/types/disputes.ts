import type {
  AdminParty,
  AdminSellerBankAccount,
  AdminTradeEvent,
  TradeStatus,
} from '@/shared/types/p2p'

export type DisputeStatus =
  | 'OPEN_UNASSIGNED'
  | 'ASSIGNED'
  | 'IN_REVIEW'
  | 'EVIDENCE_REQUIRED'
  | 'RESOLVED'
  | 'CANCELLED'

export type DisputePriority = 'LOW' | 'NORMAL' | 'HIGH'

export type DisputeResolution = 'FORCE_COMPLETE' | 'FORCE_CANCEL' | 'RESUME'

export type DisputeReasonCode =
  | 'NOT_RECEIVED'
  | 'SELLER_NO_CONFIRM'
  | 'SELLER_CONFIRMATION_TIMEOUT'
  | 'FALSE_REPORT'
  | 'WRONG_AMOUNT'
  | 'WRONG_ACCOUNT'
  | 'ADMIN_OPENED'

export type AdminDisputeListItem = {
  id: string
  disputeNumber: string
  tradeId: string
  tradeNumber: string
  status: DisputeStatus
  priority: DisputePriority
  reasonCode: string
  buyer: AdminParty
  seller: AdminParty
  paymentAmount: string
  coinAmount: string
  assignedAdminUserId: string | null
  requestedAt: string
  resolution?: DisputeResolution | null
  resolvedAt?: string | null
}

export type AdminDisputeTradeSnapshot = {
  id: string
  tradeNumber: string
  status: TradeStatus
  coinAmount: string
  paymentAmount: string
  buyer: AdminParty
  seller: AdminParty
  sellerBankAccount: AdminSellerBankAccount
  buyerReportedPaidAt: string | null
  sellerConfirmationDueAt: string | null
  events: AdminTradeEvent[]
}

export type AdminDisputeDetail = AdminDisputeListItem & {
  assignedAt: string | null
  trade: AdminDisputeTradeSnapshot
}

export type DisputeSearchParams = {
  status?: DisputeStatus
  reasonCode?: DisputeReasonCode | string
  priority?: DisputePriority
  assignee?: 'me' | 'unassigned' | string
  keyword?: string
  page?: number
  size?: number
  partyUserId?: string
}

export type AssignDisputeBody = {
  adminUserId?: string
}

export type DisputeMessageActorRole = 'SYSTEM' | 'BUYER' | 'SELLER' | 'ADMIN'

export type AdminDisputeMessage = {
  id: string
  actionType: 'MESSAGE' | 'INTERNAL_NOTE' | 'EVIDENCE'
  isInternal: boolean
  actorUserId: string | null
  actorRole: DisputeMessageActorRole
  body: string
  imageUrl?: string | null
  createdAt: string
}

export type SendDisputeMessageBody = {
  body: string
  isInternal?: boolean
}

export type DisputeMacro = {
  id: string
  title: string
  body: string
  isInternal: boolean
}
