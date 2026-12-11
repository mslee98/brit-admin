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
  /** LEGACY_CONFIRM = 업체가 confirm 호출 · BRIT_OPERATIONS = Brit이 업체 Operations API 호출 */
  processingModel: PartnerClientProcessingModel
  operationsBaseUrl: string | null
  status: PartnerClientStatus
  scopes: PartnerClientScopeCode[]
  origins: string[]
  hasActiveApiSecret: boolean
  createdAt: string
  updatedAt: string
}

export type PartnerClientProcessingModel = 'LEGACY_CONFIRM' | 'BRIT_OPERATIONS'

/** 발급·회전 직후에만 원문 키가 한 번 담긴다. */
export type PartnerClientIssued = PartnerClient & {
  apiSecretPlaintext: string | null
  operationsSigningSecretPlaintext?: string | null
  webhookSecretPlaintext?: string | null
  /** 회전했으면 이전 키가 함께 인정·병행 서명되는 마지막 시각 (24시간 유예) */
  previousKeyExpiresAt?: string | null
}

export type PartnerClientChangedField =
  | 'name'
  | 'webhookUrl'
  | 'processingModel'
  | 'operationsBaseUrl'
  | 'scopes'
  | 'origins'

/** PATCH Client 응답의 변경 요약 (brit-api PartnerClientChangeSummaryDto) */
export type PartnerClientChangeSummary = {
  changedFields: PartnerClientChangedField[]
  /** 대기 중 Webhook을 새 URL로 옮긴 건수 */
  webhookDeliveriesRedirected: number
  /** Webhook URL 삭제로 전송을 멈춘 대기 건수 */
  webhookDeliveriesSkipped: number
  issuedSecrets: Array<'OPERATIONS_SIGNING_SECRET' | 'WEBHOOK_SECRET'>
  /** 서버가 만든 후속 조치 안내 (해요체) */
  notices: string[]
}

export type PartnerClientUpdated = PartnerClientIssued & {
  changeSummary: PartnerClientChangeSummary
}

/** POST clients/:id/webhook-test 응답 (진단용, 원장·Delivery 불변) */
export type PartnerWebhookTestResult = {
  ok: boolean
  eventId: string
  destinationUrl: string
  httpStatus: number | null
  durationMs: number
  keyId: string
  sentPreviousSignature: boolean
  errorCode: string | null
  responseSnippet: string | null
  /** 서버가 만든 결과 설명 (해요체) */
  message: string
}

/** GET clients/:id/in-flight — 연동 주소 전환 전 점검 (조회 시점 스냅샷) */
export type PartnerClientInFlight = {
  partnerClientId: string
  checkedAt: string
  /** 업체 Operations 응답을 기다리는 Exchange (REQUESTED · ASSET_LOCKED · PARTNER_PROCESSING) */
  inFlightExchangeCount: number
  /** 수동 정산 대기 (RECONCILIATION_REQUIRED) */
  reconciliationRequiredCount: number
  /** 사용자 승인 후 처리 중인 결제 Intent */
  processingPaymentIntentCount: number
  /** 아직 안 보낸 Webhook (PENDING · CLAIMED) */
  pendingWebhookDeliveryCount: number
  /** 재시도를 다 쓴 Webhook (FAILED) */
  failedWebhookDeliveryCount: number
  /** 진행 중 Exchange · 처리 중 Intent · 수동 정산이 모두 0이면 true */
  readyToSwitchOperations: boolean
  /** 서버가 만든 안내 (해요체) */
  notices: string[]
  message: string
}

/** POST webhook-deliveries/:id/retry 응답 */
export type PartnerWebhookRetryResult = {
  id: string
  status: string
  destinationUrl: string
  previousDestinationUrl: string | null
  remainingAttempts: number
  message: string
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
  processingModel?: PartnerClientProcessingModel
  operationsBaseUrl?: string | null
  /** true면 Operations 서명 키를 새로 발급 (이전 키는 24시간 유예 후 만료) */
  issueOperationsSigningSecret?: boolean
  /** true면 Webhook 서명 키를 새로 발급 (이전 키는 24시간 유예 후 만료) */
  issueWebhookSecret?: boolean
  scopes?: PartnerClientScopeCode[]
  origins?: string[]
  reason: string
}

export type PartnerFeeTarget = 'CHARGE' | 'REDEEM' | 'ALL'

export type FeeRoundingRule = 'FLOOR' | 'ROUND' | 'CEIL'

export type PartnerFeePolicy = {
  id: string
  partnerId: string
  feeTarget: PartnerFeeTarget
  feeRateBps: number
  fixedFeeAmount: string
  roundingRule: FeeRoundingRule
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
  /** 정산 주기·기한은 업체 정산 정책(AD-7 B)으로 옮겼다 */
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

/** AD-7 A 수수료 발생 내역 — 정산(SETTLED)·무효(VOID) 전이는 아직 API가 없다 */
export type PartnerFeeAccrualStatus = 'ACCRUED' | 'SETTLED' | 'VOID'

export type PartnerFeeAccrualListItem = {
  id: string
  partnerExchangeId: string
  feePolicyId: string
  exchangeType: PartnerExchangeType
  grossAmount: string
  feeRateBps: number
  fixedFeeAmount: string
  percentageFeeAmount: string
  totalFeeAmount: string
  status: PartnerFeeAccrualStatus
  accruedAt: string
  settledAt: string | null
  exchangeNumber: string | null
  /** 지금 묶인 유효 정산서 (AD-7 B). 없으면 null */
  statementId: string | null
  statementNumber: string | null
}

/** `from` 이상 · `to` 미만 (`accruedAt`, ISO8601) */
export type PartnerFeeAccrualSearchParams = {
  exchangeType?: PartnerExchangeType | 'ALL'
  status?: PartnerFeeAccrualStatus | 'ALL'
  from?: string
  to?: string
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
    partnerTransactionId: string | null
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
