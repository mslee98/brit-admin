import type {
  PartnerExchangeType,
  PartnerStatus,
} from '@/shared/types/partner'
import type { PartnerSettlementCycle } from '@/shared/types/partnerSettlement'

/**
 * 어드민 대시보드 응답 — 계약 `brit-api/docs/p0/p0-admin-dashboard.md` (v0.7)
 *
 * - 금액은 bigint 문자열, 비율은 bps(1% = 100) 정수, 시간은 초.
 * - 기간 값은 `{ value, previous }`. `ALL`이면 `previous`는 null.
 * - 분모가 0이면 비율 `value`는 null ('—'로 보이고 0과 구분한다).
 */

export type DashboardPeriod = 'ALL' | 'MONTH' | 'WEEK' | 'DAY'
export type DashboardBucket = 'DAY' | 'WEEK' | 'MONTH'

export type DashboardPeriodParams = {
  period: DashboardPeriod
  /** `YYYY-MM-DD` (KST). `ALL`이면 보내지 않는다 */
  date?: string
}

export type DashboardSeriesParams = {
  bucket: DashboardBucket
  from: string
  to: string
}

export type DashboardRange = {
  period: DashboardPeriod
  /** KST 첫 날. `ALL`이면 null */
  from: string | null
  to: string
  timezone: string
  /** 기간이 아직 끝나지 않음 (오늘 포함) */
  partial: boolean
}

export type DashboardPreviousRange = { from: string; to: string }

export type AmountValue = { value: string; previous: string | null }
export type CountValue = { value: number; previous: number | null }
export type RatioValue = {
  value: number | null
  previous: number | null
  weighted?: boolean
}
export type NullableAmountValue = {
  value: string | null
  previous: string | null
}
export type CountAmount = { count: number; amount: string }

type PeriodMeta = {
  range: DashboardRange
  previousRange: DashboardPreviousRange | null
  asOf: string
}

type SeriesMeta = {
  bucket: DashboardBucket
  from: string
  to: string
  timezone: string
  asOf: string
}

// ───────────── 회원 (M1~M6) ─────────────

type CountOnly = { count: CountValue }
type CountCoin = CountOnly & { coinAmount: AmountValue }

export type MemberDashboardSummary = PeriodMeta & {
  trades: {
    completed: CountCoin & { paymentAmount: AmountValue }
    created: CountOnly
    cancelled: CountOnly
    paymentTimedOut: CountOnly
    sellerConfirmTimedOut: CountOnly
    traders: CountValue
    buyers: CountValue
    sellers: CountValue
  }
  orders: {
    buyCreated: CountCoin
    sellListed: CountCoin
    buyExpired: CountOnly
    buyCancelled: CountOnly
  }
  disputes: {
    opened: CountValue
    resolved: CountValue
    rateBps: RatioValue
  }
  members: {
    submitted: CountValue
    approved: CountValue
    rejected: CountValue
    suspended: CountValue
    bankChangeRequested: CountValue
  }
}

export type MemberDashboardLive = {
  asOf: string
  matching: { count: number; coinAmount: string }
  sellerResponsePending: { count: number }
  market: { count: number; remainingCoinAmount: string }
  tradesInProgress: {
    WAITING_BUYER_PAYMENT: number
    WAITING_SELLER_CONFIRMATION: number
    COIN_TRANSFERRING: number
  }
  stuck: {
    paymentTimeout: number
    disputed: number
    disputesUnassigned: number
    transferOver30m: { count: number; tradeIds: string[] }
  }
}

export type DashboardSignalLevel = 'OK' | 'WARNING' | 'CRITICAL'
export type DashboardSignalUnit = 'BPS' | 'SECONDS' | 'COUNT'

export type MemberHealthSignalId =
  | 'MATCH_SUCCESS_RATE'
  | 'DEMAND_SUPPLY_RATIO'
  | 'SELLER_ACCEPT_RATE'
  | 'PAYMENT_TIMEOUT_RATE'
  | 'DISPUTE_RATE'
  | 'TRADE_DURATION_MEDIAN'
  | 'TRANSFER_STUCK'

export type SignalBound = {
  min: number | null
  max: number | null
  maxRatioToPreviousBps: number | null
}

export type MemberHealthSignal = {
  id: MemberHealthSignalId
  unit: DashboardSignalUnit
  value: number | null
  previous: number | null
  level: DashboardSignalLevel
  threshold: { warning: SignalBound | null; critical: SignalBound | null }
  numerator: string | null
  denominator: string | null
}

export type MemberDashboardHealth = PeriodMeta & {
  signals: MemberHealthSignal[]
  funnel: {
    buyOrders: number
    matched: number
    tradeCreated: number
    paymentReported: number
    completed: number
  }
  stageMedians: {
    createdToReported: RatioValue
    reportedToConfirmed: RatioValue
    confirmedToCompleted: RatioValue
  }
  matchAttempts: CountValue
}

export type DashboardBreakdownItem = {
  key: string
  count: number
  coinAmount?: string
}

export type MemberDashboardBreakdowns = PeriodMeta & {
  tradeCancellationReasons: DashboardBreakdownItem[]
  disputeReasons: DashboardBreakdownItem[]
  disputeResolutions: DashboardBreakdownItem[]
  matchFailureReasons: DashboardBreakdownItem[]
  sellerRejectionReasons: DashboardBreakdownItem[]
  tradeRequestOutcomes: DashboardBreakdownItem[]
  tradeOrigins: DashboardBreakdownItem[]
  disputeHandling: {
    resolveMedianSeconds: RatioValue
    unassignedMedianSeconds: RatioValue
  }
  repeatDisputeMembers: CountValue
}

export type MemberSeriesItem = {
  key: string
  completedCount: number
  completedCoinAmount: string
  paymentAmount: string
  createdCount: number
  cancelledCount: number
  disputesOpened: number
}

export type MemberDashboardSeries = SeriesMeta & { items: MemberSeriesItem[] }

export type MemberTopRank = 'BUY' | 'SELL' | 'DISPUTE' | 'CANCEL'

export type MemberTopItem = {
  userId: string
  name: string | null
  loginId: string
  count: number
  coinAmount: string
  firstTradeInRange: boolean
}

export type MemberDashboardTop = PeriodMeta & {
  rank: MemberTopRank
  items: MemberTopItem[]
  newTraders: number
}

// ───────────── 업체 (P1~P7) ─────────────

type ExchangeType = PartnerExchangeType

type ExchangeTypeSummary = {
  completedCount: CountValue
  completedAmount: AmountValue
  failedCount: CountValue
  reconciliationRequired: CountAmount
}

export type PartnerDashboardSummary = PeriodMeta & {
  partnerId: string | null
  fees: {
    accrued: AmountValue
    byType: Record<ExchangeType, string>
    contractBasis: AmountValue
    promotionDiscount: AmountValue
    promotionDiscountUnknown: { count: number; grossAmount: string }
    unclassified: { count: number; grossAmount: string; fee: string }
    limitedPolicyShare: { grossAmount: string; fee: string }
    percentagePart: string
    fixedPart: string
    voided: AmountValue
    effectiveRateBps: RatioValue
    avgFeePerExchange: NullableAmountValue
  }
  exchanges: Record<ExchangeType, ExchangeTypeSummary> & {
    netFlow: AmountValue
    durationMedianSeconds: RatioValue
  }
  intents: {
    created: number
    authorized: number
    completed: number
    expired: number
    cancelled: number
    failed: number
    missedFeeEstimate: string
  }
  users: {
    active: CountValue
    linkedTotal: number
    newLinks: CountValue
  }
}

export type PartnerIntegrityCheckId =
  | 'FEE_MISSING'
  | 'NO_POLICY_NOW'
  | 'NO_POLICY_SOON'
  | 'CALC_MISMATCH'
  | 'SHADOWED_POLICY'
  | 'ZERO_RATE_CONTRACT'
  | 'LIMITED_ABOVE_CONTRACT'
  | 'LIMITED_ENDING_SOON'
  | 'SETTLEMENT_POLICY_REVIEW'

export type DashboardCheckLevel = 'CRITICAL' | 'WARNING' | 'INFO'

export type PartnerIntegrityCheck = {
  id: PartnerIntegrityCheckId
  level: DashboardCheckLevel
  count: number
  items: Array<{
    partnerId: string
    partnerName: string
    target: ExchangeType | null
    /** 최대 20개 — 수수료 누락·계산 불일치는 전환 id, 정책 항목은 정책 id */
    refIds: string[]
  }>
}

export type PartnerDashboardIntegrity = {
  asOf: string
  checks: PartnerIntegrityCheck[]
}

/** 지금 적용 중인 요율 (P6 · P4 `rates`) */
export type PartnerRate = {
  policyId: string
  rateBps: number
  fixedFee: string
  /** 기간 한정 정책 */
  limited: boolean
  effectiveTo: string | null
  /** 지금 적용 정책이 기간 한정이면 그 대상의 계약 요율 */
  contractRateBps: number | null
  /** 기간 한정 정책이 끝난 뒤 적용될 요율 */
  afterRateBps: number | null
}

export type PartnerRankingSort = 'FEE' | 'GROSS' | 'FAILURE_RATE' | 'DISCOUNT'

export type PartnerRankingFigures = {
  charge: CountAmount
  redeem: CountAmount
  fee: string
  effectiveRateBps: number | null
  promotionDiscount: string
  failedCount: number
  completionRateBps: number | null
  reconciliationRequired: CountAmount
}

export type PartnerRankingItem = PartnerRankingFigures & {
  partnerId: string
  partnerName: string
  partnerStatus: PartnerStatus
  rates: Record<ExchangeType, PartnerRate | null>
  feeShareBps: number | null
  creditUsageBps: number | null
}

export type PartnerDashboardRanking = PeriodMeta & {
  sort: PartnerRankingSort
  items: PartnerRankingItem[]
  total: PartnerRankingFigures
}

/** P2 v0.9 (AD-7 B) — 정산서 전 미정산 / 이번 정산금 / 기존 미납 / 전체 미납 */
export type PartnerDashboardReceivables = {
  asOf: string
  total: {
    accrued: string
    count: number
    unbilledAmount: string
    currentDue: string
    priorDue: string
    totalDue: string
    overdueAmount: string
  }
  items: Array<{
    partnerId: string
    partnerName: string
    /** ACCRUED 전체 (정산서에 들어갔지만 아직 정산 완료가 아닌 것 포함) */
    accrued: string
    count: number
    oldestAccruedAt: string | null
    /** 아직 정산서에 없는 수수료 */
    unbilledAmount: string
    unbilledCount: number
    /** 가장 최근 정산서의 남은 금액 */
    currentDue: string
    /** 그 전 정산서들의 남은 금액 */
    priorDue: string
    totalDue: string
    overdueAmount: string
    earliestDueAt: string | null
    settledTotal: string
    settlementCycle: PartnerSettlementCycle | null
    requiresReview: boolean
  }>
}

/** 업체 지급 작업 이상 (P9 · AD-8) — 지금 기준 */
export type PartnerJobAbnormalKind =
  | 'FAILED'
  | 'MANUAL_REVIEW'
  | 'RETRYING'
  | 'PAUSED'

export type PartnerJobAbnormalCounts = {
  failed: number
  manualReview: number
  retrying: number
  paused: number
}

export type PartnerJobAbnormalRef = {
  exchangeId: string
  jobId: string
  kind: PartnerJobAbnormalKind
  lastErrorCode: string | null
  attemptCount: number
  since: string
}

export type PartnerDashboardJobs = {
  asOf: string
  total: PartnerJobAbnormalCounts
  items: Array<
    PartnerJobAbnormalCounts & {
      partnerId: string
      partnerName: string
      oldestSince: string
      refs: PartnerJobAbnormalRef[]
    }
  >
}

export type PartnerSeriesItem = {
  key: string
  feeCharge: string
  feeRedeem: string
  promotionDiscount: string
  grossCharge: string
  grossRedeem: string
  countCharge: number
  countRedeem: number
}

export type PartnerDashboardSeries = SeriesMeta & {
  partnerId: string | null
  items: PartnerSeriesItem[]
}

export type LimitedPolicyItem = {
  policyId: string
  partnerId: string
  partnerName: string
  target: ExchangeType | 'ALL'
  rateBps: number
  /** 정책 시작 시각의 대상별 계약 요율 — 계약이 없으면 null */
  contractRates: Partial<Record<ExchangeType, number | null>>
  effectiveFrom: string
  effectiveTo: string
  remainingDays: number
  reason: string | null
  fee: string
  cost: string
  unknownCount: number
  /** 참고 — 정책 기간 vs 바로 앞 같은 길이. 인과가 아니다 */
  effect: { during: CountAmount; before: CountAmount }
}

export type PartnerDashboardLimitedPolicies = PeriodMeta & {
  items: LimitedPolicyItem[]
}
