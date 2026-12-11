export type AdminParty = {
  userId: string
  loginId: string
  name: string
}

export type TradeStatus =
  | 'WAITING_BUYER_PAYMENT'
  | 'PAYMENT_TIMEOUT'
  | 'WAITING_SELLER_CONFIRMATION'
  | 'COIN_TRANSFERRING'
  | 'DISPUTED'
  | 'COMPLETED'
  | 'CANCELLED'

export type BuyOrderStatus =
  | 'MATCHING'
  | 'REQUEST_PENDING'
  | 'MATCHED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'

export type SellOrderStatus =
  | 'OPEN'
  | 'PARTIALLY_MATCHED'
  | 'FULLY_RESERVED'
  | 'COMPLETED'
  | 'CANCELLED'

export type MatchingAttemptResult = 'MATCHED' | 'NO_MATCH' | 'SUGGESTED'

export type AdminTradeListItem = {
  id: string
  tradeNumber: string
  buyer: AdminParty
  seller: AdminParty
  coinAmount: string
  paymentAmount: string
  status: TradeStatus
  buyerPaymentDueAt: string
  sellerConfirmationDueAt: string | null
  buyerReportedPaidAt: string | null
  createdAt: string
}

export type AdminTradeOrderRef = {
  id: string
  orderNumber: string
}

export type AdminSellerBankAccount = {
  bankCode: string
  bankName: string
  /** 거래 생성 시점 스냅샷의 전체 번호 — 관리자 API 전용 (brit-api `p0-6-trade.md`) */
  accountNumber: string
  accountNumberMasked: string
  holderName: string
}

export type AdminTradeCoinLot = {
  coinLotId: string
  allocatedAmount: string
  transferredAmount: string
  returnedAmount: string
}

export type AdminTradeEvent = {
  eventCode: string
  previousStatus: TradeStatus | null
  newStatus: TradeStatus | null
  actorType: string
  actorUserId: string | null
  message: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

export type AdminTradeDispute = {
  id: string
  disputeNumber: string
  status: string
  priority: string
  reasonCode: string
  requestedAt: string
  assignedAdminUserId: string | null
  /** 담당 관리자 이름 — 미배정이면 null */
  assignedAdminName: string | null
  assignedAt: string | null
}

export type AdminTradeDetail = {
  id: string
  tradeNumber: string
  status: TradeStatus
  coinAmount: string
  paymentAmount: string
  buyer: AdminParty
  seller: AdminParty
  sellerBankAccount: AdminSellerBankAccount
  buyOrder: AdminTradeOrderRef
  sellOrder: AdminTradeOrderRef
  coinLots: AdminTradeCoinLot[]
  events: AdminTradeEvent[]
  dispute: AdminTradeDispute | null
  buyerPaymentDueAt: string
  buyerPaymentTimeoutSeconds: number
  sellerConfirmationDueAt: string | null
  sellerConfirmationTimeoutSeconds: number
  buyerReportedPaidAt: string | null
  sellerConfirmedAt: string | null
  completedAt: string | null
  cancelledAt: string | null
  createdAt: string
}

export type TradeSearchParams = {
  keyword?: string
  status?: TradeStatus
  buyerUserId?: string
  sellerUserId?: string
  createdFrom?: string
  createdTo?: string
  isTimedOut?: boolean
  partyUserId?: string
  page?: number
  size?: number
}

export type TradeTimeoutSearchParams = {
  keyword?: string
  createdFrom?: string
  createdTo?: string
  page?: number
  size?: number
}

export type AdminBuyOrderListItem = {
  id: string
  orderNumber: string
  buyer: AdminParty
  coinAmount: string
  status: BuyOrderStatus
  rematchCount: number
  matchedAt: string | null
  createdAt: string
}

export type AdminSellOrderListItem = {
  id: string
  orderNumber: string
  seller: AdminParty
  originalCoinAmount: string
  remainingCoinAmount: string
  reservedCoinAmount: string
  completedCoinAmount: string
  minimumTradeAmount: string
  status: SellOrderStatus
  createdAt: string
}

export type AdminMatchingAttempt = {
  id: string
  buyOrderId: string
  sellOrderId: string | null
  result: string
  tradeId: string | null
  reasonCode: string | null
  attemptedAt: string
}

export type AdminBuyOrderDetail = {
  id: string
  orderNumber: string
  buyer: AdminParty
  coinAmount: string
  status: BuyOrderStatus
  rematchCount: number
  nextMatchableAt: string | null
  matchedAt: string | null
  completedAt: string | null
  cancelledAt: string | null
  createdAt: string
  matchingAttempts?: AdminMatchingAttempt[]
}

export type AdminSellOrderCoinLot = {
  coinLotId: string
  sourceType: string | null
  lockedAmount: string
  consumedAmount: string
  releasedAmount: string
}

export type AdminSellOrderDetail = {
  id: string
  orderNumber: string
  seller: AdminParty
  originalCoinAmount: string
  remainingCoinAmount: string
  reservedCoinAmount: string
  completedCoinAmount: string
  minimumTradeAmount: string
  minSplitRatioBpsSnapshot: number
  status: SellOrderStatus
  completedAt: string | null
  cancelledAt: string | null
  createdAt: string
  matchingAttempts?: AdminMatchingAttempt[]
}

export type BuyOrderSearchParams = {
  keyword?: string
  buyerUserId?: string
  status?: BuyOrderStatus
  createdFrom?: string
  createdTo?: string
  page?: number
  size?: number
}

export type SellOrderSearchParams = {
  keyword?: string
  sellerUserId?: string
  status?: SellOrderStatus
  createdFrom?: string
  createdTo?: string
  page?: number
  size?: number
}

export type MatchingPolicy = {
  id: string
  minSplitRatioBps: number
  buyerPaymentTimeoutSeconds: number
  sellerConfirmationTimeoutSeconds: number
  maxRematchCount: number
  isActive: boolean
  effectiveFrom: string
  reason: string | null
  createdByUserId: string | null
  createdAt: string
}

export type MatchingPolicySearchParams = {
  page?: number
  size?: number
}

export type CreateMatchingPolicyBody = {
  minSplitRatioBps: number
  buyerPaymentTimeoutSeconds: number
  sellerConfirmationTimeoutSeconds: number
  maxRematchCount: number
  effectiveFrom: string
  reason: string
}

export type OpenDisputeBody = {
  reasonCode: string
  reason: string
}

export type DisputeResolution = 'FORCE_COMPLETE' | 'FORCE_CANCEL' | 'RESUME'

export type ResolveDisputeBody = {
  resolution: DisputeResolution
  reason: string
}
