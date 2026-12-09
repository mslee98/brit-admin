export type PartnerStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED'

export type PartnerMemberRole = 'OWNER' | 'MANAGER'

export type PartnerMemberStatus = 'ACTIVE' | 'REMOVED'

export type Partner = {
  id: string
  code: string
  name: string
  status: PartnerStatus
  contactName: string
  contactPhone: string
  contactEmail: string
  contactTelegram: string | null
  memo: string | null
  createdAt: string
  updatedAt: string
}

export type PartnerMember = {
  id: string
  partnerId: string
  userId: string
  loginId: string
  nickname: string | null
  realName: string | null
  role: PartnerMemberRole
  status: PartnerMemberStatus
  joinedAt: string | null
  removedAt: string | null
  createdAt: string
  updatedAt: string
}

export type PartnerSearchParams = {
  keyword?: string
  status?: PartnerStatus | 'ALL'
  page?: number
  size?: number
}

/** 동기 CHARGE/REDEEM 전 준비 상태 (Admin·포털 dashboard 공유) */
export type PartnerDashboardSetup = {
  assetReady: boolean
  feePolicyReady: boolean
  availableBalance: string
  creditLimit: string
  remainingCredit: string
}

/** Admin 업체 상세 상단 운영 요약 (포털 dashboard와 동일 필드) */
export type PartnerDashboard = {
  partnerId: string
  partnerCode: string
  partnerName: string
  partnerStatus: PartnerStatus
  /** '오늘' 기준 시간대 — 'Asia/Seoul' (brit-api p0-admin-dashboard.md §4.8) */
  timezone: string
  /** '오늘' KST 날짜 YYYY-MM-DD */
  todayDate: string
  todayFeeAmount: string
  cumulativeFeeAmount: string
  accruedFeeAmount: string
  todayChargeCount: number
  todayRedeemCount: number
  todayChargeAmount: string
  todayRedeemAmount: string
  activeFeePolicyId: string | null
  activeFeeRateBps: number | null
  setup: PartnerDashboardSetup
}

/** 업체 Coin 지갑. REDEEM 후 availableBalance >= -creditLimit 이어야 해요. */
export type PartnerWallet = {
  availableBalance: string
  lockedBalance: string
  creditLimit: string
  /** 추가로 환전 가능한 금액 (availableBalance + creditLimit) */
  remainingCredit: string
}

export type UpdatePartnerCreditLimitBody = {
  creditLimit: string
  reason?: string
}

export type CreatePartnerBody = {
  code: string
  name: string
  contactName: string
  contactPhone: string
  contactEmail: string
  contactTelegram?: string | null
  memo?: string | null
  reason?: string
}

export type UpdatePartnerBody = {
  name?: string
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  contactTelegram?: string | null
  memo?: string | null
  reason: string
}

export type AssignPartnerMemberBody = {
  userId: string
  role: PartnerMemberRole
  reason?: string
}

export type UpdatePartnerMemberBody = {
  role: PartnerMemberRole
  reason: string
}

export type PartnerClientEnvironment = 'SANDBOX' | 'PRODUCTION'

export type PartnerClientType = 'SERVER' | 'PUBLIC_SDK'

export type PartnerClientStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED'

export type PartnerClientScopeCode =
  | 'USER_LINK'
  | 'BALANCE_READ'
  | 'EXCHANGE_CHARGE'
  | 'EXCHANGE_REDEEM'
  | 'STATUS_READ'

export type PartnerClient = {
  id: string
  partnerId: string
  clientId: string
  clientType: PartnerClientType
  environment: PartnerClientEnvironment
  name: string
  webhookUrl: string | null
  status: PartnerClientStatus
  scopes: PartnerClientScopeCode[]
  origins: string[]
  hasActiveApiSecret: boolean
  createdAt: string
  updatedAt: string
}

export type PartnerClientIssued = PartnerClient & {
  apiSecretPlaintext: string | null
}

export type CreatePartnerClientBody = {
  environment: PartnerClientEnvironment
  clientType: PartnerClientType
  name: string
  webhookUrl?: string | null
  scopes: PartnerClientScopeCode[]
  origins?: string[]
  reason: string
}

export type UpdatePartnerClientBody = {
  name?: string
  webhookUrl?: string | null
  scopes?: PartnerClientScopeCode[]
  origins?: string[]
  reason: string
}

export type PartnerFeeTarget = 'CHARGE' | 'REDEEM' | 'ALL'

export type FeeRoundingRule = 'FLOOR' | 'ROUND' | 'CEIL'

export type FeeSettlementCycle = 'DAILY' | 'WEEKLY' | 'MONTHLY'

export type PartnerFeePolicy = {
  id: string
  partnerId: string
  feeTarget: PartnerFeeTarget
  feeRateBps: number
  fixedFeeAmount: string
  roundingRule: FeeRoundingRule
  settlementCycle: FeeSettlementCycle
  settlementWeekday: number | null
  paymentDueDays: number
  effectiveFrom: string
  effectiveTo: string | null
  isActive: boolean
  createdByUserId: string
  createdAt: string
  updatedAt: string
}

export type CreatePartnerFeePolicyBody = {
  feeTarget: PartnerFeeTarget
  feeRateBps: number
  fixedFeeAmount?: number
  roundingRule?: FeeRoundingRule
  settlementCycle?: FeeSettlementCycle
  settlementWeekday?: number | null
  paymentDueDays?: number
  effectiveFrom: string
  effectiveTo?: string | null
  isActive?: boolean
  /** 필수 5~500자 (D-17, 감사 로그) */
  reason: string
}

/** 업체 전환 목록 (Admin exchanges 탭) */
export type PartnerExchangeType = 'CHARGE' | 'REDEEM'

export type PartnerExchangeStatus =
  | 'REQUESTED'
  | 'ASSET_LOCKED'
  | 'PARTNER_PROCESSING'
  | 'COMPLETED'
  | 'FAILED_CONFIRMED'
  | 'RECONCILIATION_REQUIRED'

export type PartnerExchangeListItem = {
  id: string
  exchangeNumber: string
  exchangeType: PartnerExchangeType
  amount: string
  status: PartnerExchangeStatus
  userId: string
  partnerTransactionId: string | null
  requestedAt: string
  completedAt: string | null
  failedAt: string | null
  failureCode: string | null
  failureMessage: string | null
}

export type PartnerExchangeSearchParams = {
  exchangeType?: PartnerExchangeType | 'ALL'
  status?: PartnerExchangeStatus | 'ALL'
  page?: number
  size?: number
}

/** B4-6 업체 결과 확인 (API 용어: reconciliation) */
export type ReconPriority = 'HIGH' | 'MEDIUM' | 'LOW'

export type ReconciliationSearchParams = {
  partnerId?: string
  includeStale?: boolean
  olderThanMinutes?: number
  page?: number
  size?: number
}

export type ReconciliationQueueItem = {
  exchangeId: string
  exchangeNumber: string
  partnerId: string
  partnerName: string
  amount: string
  status: string
  externalResultStatus: string
  jobStatus: string | null
  lastAttemptResult: string | null
  intentId: string | null
  ageMinutes: number
  priority: ReconPriority
  requestedAt: string
  assetLockedAt: string | null
}

export type ReconciliationMetrics = {
  reconciliationRequiredCount: number
  lockedAmountTotal: string
  oldestAgeMinutes: number | null
  partnerSucceededBritOpenCount: number
  webhookDeliveryFailedCount: number
}

export type ReconciliationOpsNote = {
  id: string
  authorUserId: string
  note: string
  action: string
  createdAt: string
}

export type ReconciliationDetail = {
  exchangeId: string
  exchangeNumber: string
  partnerId: string
  partnerName: string
  amount: string
  status: string
  externalResultStatus: string
  partnerTransactionId: string | null
  failureCode: string | null
  failureMessage: string | null
  intentId: string | null
  externalOrderId: string | null
  intentStatus: string | null
  remainingLockedAmount: string
  canSettle: boolean
  attempts: Array<{
    id: string
    attemptNo: number
    attemptType: string
    result: string
    partnerStatus: string | null
    httpStatus: number | null
    errorCode: string | null
    errorMessage: string | null
    startedAt: string
    completedAt: string | null
  }>
  job: {
    id: string
    jobType: string
    status: string
    attemptCount: number
    nextRunAt: string
    lockedBy: string | null
    leaseExpiresAt: string | null
    lastErrorCode: string | null
  } | null
  events: Array<{
    id: string
    eventType: string
    payload: unknown
    createdAt: string
  }>
  deliveries: Array<{
    id: string
    status: string
    destinationUrl: string
    attemptCount: number
    lastError: string | null
    deliveredAt: string | null
  }>
  notes: ReconciliationOpsNote[]
}

export type CreateOpsNoteBody = {
  note: string
  reason?: string
}

export type ReconActionBody = {
  reason?: string
}
