import { ApiError } from '@/shared/api/types'
import {
  bucketKeys,
  isPartial,
  periodBounds,
  previousBounds,
  todayKst,
} from '@/shared/lib/dashboardPeriod'
import { delay } from '@/shared/lib/utils'
import type {
  AmountValue,
  CountValue,
  DashboardPeriod,
  DashboardPeriodParams,
  DashboardSeriesParams,
  MemberDashboardBreakdowns,
  MemberDashboardHealth,
  MemberDashboardLive,
  MemberDashboardSeries,
  MemberDashboardSummary,
  MemberDashboardTop,
  MemberHealthSignal,
  MemberTopRank,
  PartnerDashboardIntegrity,
  PartnerDashboardJobs,
  PartnerDashboardLimitedPolicies,
  PartnerDashboardRanking,
  PartnerDashboardReceivables,
  PartnerDashboardSeries,
  PartnerDashboardSummary,
  PartnerRankingItem,
  PartnerRankingSort,
  RatioValue,
} from '@/shared/types/dashboard'

/**
 * 대시보드 mock — 기간·날짜마다 다른 값이 나오도록 시드 난수를 쓴다 (같은 기간은 늘 같은 값).
 *
 * 영역별 오류 확인: 주소에 `?mockFail=summary,ranking`처럼 API 이름을 붙이면 그 요청만 실패한다.
 * 이름: summary · live · health · breakdowns · series · top · integrity · receivables · jobs · ranking · limited
 */

function failIfRequested(name: string) {
  const fail = new URLSearchParams(window.location.search).get('mockFail')
  if (fail?.split(',').includes(name)) {
    throw new ApiError({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: `샘플 오류예요 (${name}).`,
    })
  }
}

function seeded(seedText: string) {
  let h = 2166136261
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

/** 기간 단위별 규모 — 하루 대비 몇 배 */
const SCALE: Record<DashboardPeriod, number> = {
  DAY: 1,
  WEEK: 6.5,
  MONTH: 27,
  ALL: 160,
}

function periodMeta(params: DashboardPeriodParams) {
  const today = todayKst()
  const date = params.period === 'ALL' ? today : (params.date ?? today)
  if (date > today) {
    throw new ApiError({
      statusCode: 400,
      code: 'DASHBOARD_INVALID_PERIOD',
      message: '미래 날짜는 볼 수 없어요.',
    })
  }
  const bounds = periodBounds(params.period, date, today)
  return {
    range: {
      period: params.period,
      from: bounds.from,
      to: bounds.to,
      timezone: 'Asia/Seoul',
      partial: isPartial(params.period, date, today),
    },
    previousRange: previousBounds(params.period, date),
    asOf: new Date().toISOString(),
  }
}

type Gen = {
  /** 기준값 × 기간 규모 × (0.85~1.15) */
  n: (base: number) => number
  /** 직전 기간 값 (누적이면 null) */
  prev: (value: number) => number | null
  count: (base: number) => CountValue
  amount: (base: number) => AmountValue
  ratio: (value: number | null) => RatioValue
  pick: <T>(items: T[]) => T
}

function generator(params: DashboardPeriodParams, salt: string): Gen {
  const rand = seeded(`${salt}:${params.period}:${params.date ?? ''}`)
  const scale = SCALE[params.period]
  const hasPrevious = params.period !== 'ALL'
  const n = (base: number) => Math.round(base * scale * (0.85 + rand() * 0.3))
  const prev = (value: number) =>
    hasPrevious ? Math.round(value * (0.7 + rand() * 0.5)) : null
  return {
    n,
    prev,
    count: (base) => {
      const value = n(base)
      return { value, previous: prev(value) }
    },
    amount: (base) => {
      const value = n(base)
      const previous = prev(value)
      return {
        value: String(value),
        previous: previous == null ? null : String(previous),
      }
    },
    ratio: (value) => ({
      value,
      previous:
        hasPrevious && value != null
          ? Math.round(value * (0.8 + rand() * 0.4))
          : null,
    }),
    pick: (items) => items[Math.floor(rand() * items.length)],
  }
}

const MOCK_PARTNERS = [
  { id: 'p-0001', name: '에이샵' },
  { id: 'p-0002', name: '비마켓' },
  { id: 'p-0003', name: '씨스토어' },
  { id: 'p-0004', name: '디몰' },
]

const MOCK_MEMBERS = [
  { userId: 'u-1001', name: '김하늘', loginId: 'sky01' },
  { userId: 'u-1002', name: '이도윤', loginId: 'doyun' },
  { userId: 'u-1003', name: null, loginId: 'trader77' },
  { userId: 'u-1004', name: '박서연', loginId: 'seoyeon' },
  { userId: 'u-1005', name: '최민준', loginId: 'minjun_c' },
  { userId: 'u-1006', name: '정유나', loginId: 'yuna' },
  { userId: 'u-1007', name: '한지호', loginId: 'jiho' },
  { userId: 'u-1008', name: '오세린', loginId: 'serin' },
]

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString()
}

// ───────────── 회원 ─────────────

function memberSummary(params: DashboardPeriodParams): MemberDashboardSummary {
  const g = generator(params, 'member-summary')
  const completed = g.n(128)
  const created = g.n(140)
  const opened = g.n(4)
  return {
    ...periodMeta(params),
    trades: {
      completed: {
        count: { value: completed, previous: g.prev(completed) },
        coinAmount: g.amount(3_840_000),
        paymentAmount: g.amount(3_840_000),
      },
      created: { count: { value: created, previous: g.prev(created) } },
      cancelled: { count: g.count(9) },
      paymentTimedOut: { count: g.count(14) },
      sellerConfirmTimedOut: { count: g.count(2) },
      traders: g.count(96),
      buyers: g.count(61),
      sellers: g.count(42),
    },
    orders: {
      buyCreated: { count: g.count(180), coinAmount: g.amount(5_400_000) },
      sellListed: { count: g.count(75), coinAmount: g.amount(4_100_000) },
      buyExpired: { count: g.count(21) },
      buyCancelled: { count: g.count(8) },
    },
    disputes: {
      opened: { value: opened, previous: g.prev(opened) },
      resolved: g.count(3),
      rateBps: g.ratio(created ? Math.round((opened / created) * 10_000) : null),
    },
    members: {
      submitted: g.count(12),
      approved: g.count(9),
      rejected: g.count(2),
      suspended: g.count(1),
      bankChangeRequested: g.count(3),
    },
  }
}

function memberLive(): MemberDashboardLive {
  return {
    asOf: new Date().toISOString(),
    matching: { count: 23, coinAmount: '690000' },
    sellerResponsePending: { count: 5 },
    market: { count: 41, remainingCoinAmount: '1920000' },
    tradesInProgress: {
      WAITING_BUYER_PAYMENT: 7,
      WAITING_SELLER_CONFIRMATION: 4,
      COIN_TRANSFERRING: 1,
    },
    stuck: {
      paymentTimeout: 2,
      disputed: 3,
      disputesUnassigned: 1,
      transferOver30m: { count: 1, tradeIds: ['t-90001'] },
    },
  }
}

function bound(
  min: number | null,
  max: number | null,
  maxRatioToPreviousBps: number | null = null,
) {
  return { min, max, maxRatioToPreviousBps }
}

function memberHealth(params: DashboardPeriodParams): MemberDashboardHealth {
  const g = generator(params, 'member-health')
  const buyOrders = g.n(180)
  const matched = Math.round(buyOrders * 0.73)
  const tradeCreated = Math.round(matched * 0.92)
  const paymentReported = Math.round(tradeCreated * 0.9)
  const completed = Math.round(paymentReported * 0.94)
  const attempts = g.n(50)
  const matchedAttempts = Math.round(attempts * 0.64)
  const signal = (
    id: MemberHealthSignal['id'],
    unit: MemberHealthSignal['unit'],
    value: number | null,
    level: MemberHealthSignal['level'],
    threshold: MemberHealthSignal['threshold'],
    numerator: number | null = null,
    denominator: number | null = null,
  ): MemberHealthSignal => ({
    id,
    unit,
    value,
    previous: g.ratio(value).previous,
    level,
    threshold,
    numerator: numerator == null ? null : String(numerator),
    denominator: denominator == null ? null : String(denominator),
  })
  return {
    ...periodMeta(params),
    signals: [
      signal(
        'MATCH_SUCCESS_RATE',
        'BPS',
        Math.round((matchedAttempts / attempts) * 10_000),
        'WARNING',
        { warning: bound(7000, null), critical: bound(5000, null) },
        matchedAttempts,
        attempts,
      ),
      signal(
        'DEMAND_SUPPLY_RATIO',
        'BPS',
        25_000,
        'WARNING',
        { warning: bound(5000, 20_000), critical: null },
        5_400_000,
        2_160_000,
      ),
      signal(
        'SELLER_ACCEPT_RATE',
        'BPS',
        8100,
        'OK',
        { warning: bound(6000, null), critical: bound(4000, null) },
        81,
        100,
      ),
      signal(
        'PAYMENT_TIMEOUT_RATE',
        'BPS',
        640,
        'OK',
        { warning: bound(null, 1000), critical: bound(null, 2000) },
        9,
        140,
      ),
      signal(
        'DISPUTE_RATE',
        'BPS',
        270,
        'WARNING',
        { warning: bound(null, 200), critical: bound(null, 300) },
        4,
        148,
      ),
      signal(
        'TRADE_DURATION_MEDIAN',
        'SECONDS',
        1080,
        'OK',
        { warning: bound(null, null, 15_000), critical: null },
      ),
      signal(
        'TRANSFER_STUCK',
        'COUNT',
        1,
        'CRITICAL',
        { warning: null, critical: bound(null, 0) },
      ),
    ],
    funnel: { buyOrders, matched, tradeCreated, paymentReported, completed },
    stageMedians: {
      createdToReported: g.ratio(360),
      reportedToConfirmed: g.ratio(540),
      confirmedToCompleted: g.ratio(60),
    },
    matchAttempts: { value: attempts, previous: g.prev(attempts) },
  }
}

function memberBreakdowns(
  params: DashboardPeriodParams,
): MemberDashboardBreakdowns {
  const g = generator(params, 'member-breakdowns')
  const item = (key: string, base: number, amountBase?: number) => ({
    key,
    count: g.n(base),
    ...(amountBase ? { coinAmount: String(g.n(amountBase)) } : {}),
  })
  const sorted = <T extends { count: number; key: string }>(items: T[]) =>
    items.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
  return {
    ...periodMeta(params),
    tradeCancellationReasons: sorted([
      item('구매자 요청으로 취소', 4, 120_000),
      item('입금 기한 초과', 3, 90_000),
      item('UNKNOWN', 1, 30_000),
    ]),
    disputeReasons: sorted([
      item('NOT_RECEIVED', 2, 60_000),
      item('WRONG_AMOUNT', 1, 30_000),
      item('SELLER_NO_CONFIRM', 1, 30_000),
    ]),
    disputeResolutions: sorted([
      item('FORCE_COMPLETE', 2, 60_000),
      item('FORCE_CANCEL', 1, 30_000),
    ]),
    matchFailureReasons: sorted([
      item('NO_ELIGIBLE_SELL_ORDER', 14),
      item('MAX_REMATCH_EXCEEDED', 3),
      item('SELLER_BANK_ACCOUNT_UNAVAILABLE', 1),
    ]),
    sellerRejectionReasons: sorted([
      item('NOT_AVAILABLE_NOW', 6),
      item('AMOUNT_NOT_PREFERRED', 3),
      item('OTHER', 1),
    ]),
    tradeRequestOutcomes: sorted([
      item('ACCEPTED', 81, 2_430_000),
      item('REJECTED', 10, 300_000),
      item('EXPIRED', 9, 270_000),
      item('CANCELLED_BY_BUYER', 3, 90_000),
      item('PENDING_SELLER', 2, 60_000),
    ]),
    tradeOrigins: sorted([
      item('MATCHING', 96, 2_880_000),
      item('MARKET', 30, 900_000),
      item('LEGACY', 2, 60_000),
    ]),
    disputeHandling: {
      resolveMedianSeconds: g.ratio(10_800),
      unassignedMedianSeconds: g.ratio(900),
    },
    repeatDisputeMembers: g.count(0.4),
  }
}

function memberSeries(params: DashboardSeriesParams): MemberDashboardSeries {
  const today = todayKst()
  const rand = seeded(`member-series:${params.bucket}:${params.from}`)
  const perBucket = params.bucket === 'MONTH' ? 27 : params.bucket === 'WEEK' ? 6.5 : 1
  return {
    ...params,
    timezone: 'Asia/Seoul',
    asOf: new Date().toISOString(),
    items: bucketKeys(params.bucket, params.from, params.to).map((key) => {
      const future = key > today
      const wave = 0.75 + rand() * 0.5
      const completed = future ? 0 : Math.round(128 * perBucket * wave)
      return {
        key,
        completedCount: completed,
        completedCoinAmount: String(completed * 30_000),
        paymentAmount: String(completed * 30_000),
        createdCount: future ? 0 : Math.round(completed * 1.1),
        cancelledCount: future ? 0 : Math.round(9 * perBucket * (0.5 + rand())),
        disputesOpened: future ? 0 : Math.round(4 * perBucket * rand()),
      }
    }),
  }
}

function memberTop(
  params: DashboardPeriodParams & { rank: MemberTopRank; limit?: number },
): MemberDashboardTop {
  const g = generator(params, `member-top-${params.rank}`)
  const byCount = params.rank === 'DISPUTE' || params.rank === 'CANCEL'
  const items = MOCK_MEMBERS.map((member) => {
    const count = byCount ? Math.max(1, Math.round(g.n(0.6))) : g.n(3)
    return {
      ...member,
      count,
      coinAmount: String(byCount ? count * 30_000 : g.n(120_000)),
      firstTradeInRange: g.pick([false, false, false, true]),
    }
  })
    .sort((a, b) =>
      byCount
        ? b.count - a.count || Number(b.coinAmount) - Number(a.coinAmount)
        : Number(b.coinAmount) - Number(a.coinAmount),
    )
    .slice(0, params.limit ?? 10)
  return {
    ...periodMeta(params),
    rank: params.rank,
    items,
    newTraders: g.n(1),
  }
}

// ───────────── 업체 ─────────────

function partnerSummary(
  params: DashboardPeriodParams & { partnerId?: string },
): PartnerDashboardSummary {
  const g = generator(params, `partner-summary-${params.partnerId ?? ''}`)
  const charge = g.n(23_250)
  const redeem = g.n(17_900)
  const accrued = charge + redeem
  const discount = g.n(3_630)
  const chargeGross = g.n(4_300_000)
  const redeemGross = g.n(2_590_000)
  const toAmount = (value: number): AmountValue => {
    const previous = g.prev(value)
    return {
      value: String(value),
      previous: previous == null ? null : String(previous),
    }
  }
  // 요청 → 승인 → 완료는 늘 줄어든다
  const created = g.n(380)
  const authorized = Math.round(created * 0.93)
  const completed = Math.round(authorized * 0.94)
  const lost = created - completed
  const expired = Math.round(lost * 0.6)
  const cancelled = Math.round(lost * 0.25)
  return {
    ...periodMeta(params),
    partnerId: params.partnerId ?? null,
    fees: {
      accrued: toAmount(accrued),
      byType: { CHARGE: String(charge), REDEEM: String(redeem) },
      contractBasis: toAmount(accrued + discount),
      promotionDiscount: toAmount(discount),
      promotionDiscountUnknown: { count: 0, grossAmount: '0' },
      unclassified: { count: 0, grossAmount: '0', fee: '0' },
      limitedPolicyShare: {
        grossAmount: String(Math.round(chargeGross * 0.3)),
        fee: String(Math.round(charge * 0.2)),
      },
      percentagePart: String(accrued),
      fixedPart: '0',
      voided: toAmount(g.n(300)),
      effectiveRateBps: {
        ...g.ratio(Math.round((accrued / (chargeGross + redeemGross)) * 10_000)),
        weighted: true,
      },
      avgFeePerExchange: {
        value: String(Math.round(accrued / completed)),
        previous:
          params.period === 'ALL' ? null : String(Math.round(accrued / completed) - 4),
      },
    },
    exchanges: {
      CHARGE: {
        completedCount: g.count(200),
        completedAmount: toAmount(chargeGross),
        failedCount: g.count(5),
        reconciliationRequired: { count: 1, amount: '45000' },
      },
      REDEEM: {
        completedCount: g.count(130),
        completedAmount: toAmount(redeemGross),
        failedCount: g.count(2),
        reconciliationRequired: { count: 0, amount: '0' },
      },
      netFlow: toAmount(chargeGross - redeemGross),
      durationMedianSeconds: g.ratio(42),
    },
    intents: {
      created,
      authorized,
      completed,
      expired,
      cancelled,
      failed: lost - expired - cancelled,
      missedFeeEstimate: String(lost * 64),
    },
    users: {
      active: g.count(210),
      linkedTotal: 1_840,
      newLinks: g.count(18),
    },
  }
}

function partnerIntegrity(): PartnerDashboardIntegrity {
  return {
    asOf: new Date().toISOString(),
    checks: [
      {
        id: 'FEE_MISSING',
        level: 'CRITICAL',
        count: 1,
        items: [
          {
            partnerId: 'p-0002',
            partnerName: '비마켓',
            target: 'CHARGE',
            refIds: ['ex-30021'],
          },
        ],
      },
      {
        id: 'NO_POLICY_SOON',
        level: 'CRITICAL',
        count: 1,
        items: [
          {
            partnerId: 'p-0002',
            partnerName: '비마켓',
            target: 'REDEEM',
            refIds: ['fp-2001'],
          },
        ],
      },
      {
        id: 'SHADOWED_POLICY',
        level: 'WARNING',
        count: 1,
        items: [
          {
            partnerId: 'p-0001',
            partnerName: '에이샵',
            target: 'CHARGE',
            refIds: ['fp-1003'],
          },
        ],
      },
      {
        id: 'LIMITED_ENDING_SOON',
        level: 'INFO',
        count: 2,
        items: [
          {
            partnerId: 'p-0001',
            partnerName: '에이샵',
            target: 'CHARGE',
            refIds: ['fp-1002'],
          },
          {
            partnerId: 'p-0003',
            partnerName: '씨스토어',
            target: null,
            refIds: ['fp-3002'],
          },
        ],
      },
      { id: 'NO_POLICY_NOW', level: 'CRITICAL', count: 0, items: [] },
      { id: 'CALC_MISMATCH', level: 'CRITICAL', count: 0, items: [] },
      { id: 'ZERO_RATE_CONTRACT', level: 'WARNING', count: 0, items: [] },
      { id: 'LIMITED_ABOVE_CONTRACT', level: 'WARNING', count: 0, items: [] },
      {
        id: 'SETTLEMENT_POLICY_REVIEW',
        level: 'WARNING',
        count: 1,
        items: [
          {
            partnerId: 'p-0002',
            partnerName: '비마켓',
            target: null,
            refIds: ['sp-2001'],
          },
        ],
      },
    ],
  }
}

function partnerJobs(): PartnerDashboardJobs {
  const hoursAgo = (hours: number) =>
    new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
  return {
    asOf: new Date().toISOString(),
    total: { failed: 1, manualReview: 1, retrying: 1, paused: 2 },
    items: [
      {
        partnerId: 'p-0002',
        partnerName: '비마켓',
        failed: 1,
        manualReview: 1,
        retrying: 1,
        paused: 0,
        oldestSince: hoursAgo(26),
        refs: [
          {
            exchangeId: 'ex-mock-0101',
            jobId: 'job-mock-0101',
            kind: 'FAILED',
            lastErrorCode: 'JOB_TYPE_MISMATCH',
            attemptCount: 1,
            since: hoursAgo(26),
          },
          {
            exchangeId: 'ex-mock-0102',
            jobId: 'job-mock-0102',
            kind: 'MANUAL_REVIEW',
            lastErrorCode: 'RECONCILIATION_REQUIRED',
            attemptCount: 21,
            since: hoursAgo(5),
          },
          {
            exchangeId: 'ex-mock-0103',
            jobId: 'job-mock-0103',
            kind: 'RETRYING',
            lastErrorCode: 'WORKER_EXCEPTION',
            attemptCount: 4,
            since: hoursAgo(1),
          },
        ],
      },
      {
        partnerId: 'p-0003',
        partnerName: '씨스토어',
        failed: 0,
        manualReview: 0,
        retrying: 0,
        paused: 2,
        oldestSince: hoursAgo(3),
        refs: [
          {
            exchangeId: 'ex-mock-0201',
            jobId: 'job-mock-0201',
            kind: 'PAUSED',
            lastErrorCode: 'OUTBOUND_MUTATION_PAUSED',
            attemptCount: 1,
            since: hoursAgo(3),
          },
          {
            exchangeId: 'ex-mock-0202',
            jobId: 'job-mock-0202',
            kind: 'PAUSED',
            lastErrorCode: 'OUTBOUND_MUTATION_PAUSED',
            attemptCount: 1,
            since: hoursAgo(2),
          },
        ],
      },
    ],
  }
}

function partnerReceivables(): PartnerDashboardReceivables {
  const items: PartnerDashboardReceivables['items'] = [
    {
      partnerId: 'p-0001',
      partnerName: '에이샵',
      accrued: '74200',
      count: 182,
      oldestAccruedAt: addDaysIso(-12),
      unbilledAmount: '3200',
      unbilledCount: 8,
      currentDue: '41000',
      priorDue: '30000',
      totalDue: '71000',
      overdueAmount: '30000',
      earliestDueAt: addDaysIso(-2),
      settledTotal: '520000',
      settlementCycle: 'DAILY',
      requiresReview: false,
    },
    {
      partnerId: 'p-0002',
      partnerName: '비마켓',
      accrued: '41800',
      count: 96,
      oldestAccruedAt: addDaysIso(-5),
      unbilledAmount: '1800',
      unbilledCount: 4,
      currentDue: '40000',
      priorDue: '0',
      totalDue: '40000',
      overdueAmount: '0',
      earliestDueAt: addDaysIso(3),
      settledTotal: '210000',
      settlementCycle: 'WEEKLY',
      requiresReview: true,
    },
    {
      partnerId: 'p-0003',
      partnerName: '씨스토어',
      accrued: '16400',
      count: 40,
      oldestAccruedAt: addDaysIso(-2),
      unbilledAmount: '16400',
      unbilledCount: 40,
      currentDue: '0',
      priorDue: '0',
      totalDue: '0',
      overdueAmount: '0',
      earliestDueAt: null,
      settledTotal: '0',
      settlementCycle: 'MANUAL',
      requiresReview: false,
    },
  ]
  const sum = (pick: (i: (typeof items)[number]) => string) =>
    String(items.reduce((acc, i) => acc + Number(pick(i)), 0))
  return {
    asOf: new Date().toISOString(),
    total: {
      accrued: sum((i) => i.accrued),
      count: items.reduce((acc, i) => acc + i.count, 0),
      unbilledAmount: sum((i) => i.unbilledAmount),
      currentDue: sum((i) => i.currentDue),
      priorDue: sum((i) => i.priorDue),
      totalDue: sum((i) => i.totalDue),
      overdueAmount: sum((i) => i.overdueAmount),
    },
    items,
  }
}

function partnerSeries(
  params: DashboardSeriesParams & { partnerId?: string },
): PartnerDashboardSeries {
  const today = todayKst()
  const rand = seeded(`partner-series:${params.bucket}:${params.from}`)
  const perBucket = params.bucket === 'MONTH' ? 27 : params.bucket === 'WEEK' ? 6.5 : 1
  return {
    ...params,
    partnerId: params.partnerId ?? null,
    timezone: 'Asia/Seoul',
    asOf: new Date().toISOString(),
    items: bucketKeys(params.bucket, params.from, params.to).map((key) => {
      const k = key > today ? 0 : perBucket * (0.7 + rand() * 0.6)
      return {
        key,
        feeCharge: String(Math.round(23_250 * k)),
        feeRedeem: String(Math.round(17_900 * k)),
        promotionDiscount: String(Math.round(3_630 * k * rand())),
        grossCharge: String(Math.round(4_300_000 * k)),
        grossRedeem: String(Math.round(2_590_000 * k)),
        countCharge: Math.round(200 * k),
        countRedeem: Math.round(130 * k),
      }
    }),
  }
}

function rate(
  rateBps: number,
  limited = false,
  contractRateBps: number | null = null,
): PartnerRankingItem['rates']['CHARGE'] {
  return {
    policyId: `fp-${rateBps}`,
    rateBps,
    fixedFee: '0',
    limited,
    effectiveTo: limited ? addDaysIso(22) : null,
    contractRateBps,
    afterRateBps: limited ? contractRateBps : null,
  }
}

function partnerRanking(
  params: DashboardPeriodParams & { sort?: PartnerRankingSort },
): PartnerDashboardRanking {
  const g = generator(params, 'partner-ranking')
  const sort = params.sort ?? 'FEE'
  const rows: PartnerRankingItem[] = MOCK_PARTNERS.map((partner, index) => {
    const chargeAmount = g.n(4_300_000 / (index + 1))
    const redeemAmount = g.n(2_590_000 / (index + 1))
    const fee = Math.round((chargeAmount + redeemAmount) * 0.006)
    const failed = g.n(index + 1)
    const completedCount = g.n(330 / (index + 1))
    return {
      partnerId: partner.id,
      partnerName: partner.name,
      partnerStatus: index === 3 ? 'SUSPENDED' : 'ACTIVE',
      rates: {
        CHARGE: index === 0 ? rate(30, true, 60) : rate(60),
        REDEEM: index === 2 ? null : rate(70),
      },
      charge: { count: Math.round(completedCount * 0.6), amount: String(chargeAmount) },
      redeem: { count: Math.round(completedCount * 0.4), amount: String(redeemAmount) },
      fee: String(fee),
      effectiveRateBps: Math.round((fee / (chargeAmount + redeemAmount)) * 10_000),
      promotionDiscount: index === 0 ? String(g.n(3_630)) : '0',
      failedCount: failed,
      completionRateBps: Math.round(
        (completedCount / (completedCount + failed)) * 10_000,
      ),
      reconciliationRequired:
        index === 1 ? { count: 1, amount: '45000' } : { count: 0, amount: '0' },
      feeShareBps: 0,
      creditUsageBps: index === 3 ? null : [4200, 8700, 1500][index],
    }
  })
  const totalFee = rows.reduce((sum, r) => sum + Number(r.fee), 0)
  for (const row of rows) {
    row.feeShareBps = totalFee ? Math.round((Number(row.fee) / totalFee) * 10_000) : null
  }
  const gross = (r: PartnerRankingItem) =>
    Number(r.charge.amount) + Number(r.redeem.amount)
  const failureRate = (r: PartnerRankingItem) => 10_000 - (r.completionRateBps ?? 10_000)
  const key: Record<PartnerRankingSort, (r: PartnerRankingItem) => number> = {
    FEE: (r) => Number(r.fee),
    GROSS: gross,
    FAILURE_RATE: failureRate,
    DISCOUNT: (r) => Number(r.promotionDiscount),
  }
  rows.sort((a, b) => key[sort](b) - key[sort](a))
  const sum = (pick: (r: PartnerRankingItem) => number) =>
    rows.reduce((acc, r) => acc + pick(r), 0)
  const totalGross = sum(gross)
  const totalFailed = sum((r) => r.failedCount)
  const totalCount = sum((r) => r.charge.count + r.redeem.count)
  return {
    ...periodMeta(params),
    sort,
    items: rows,
    total: {
      charge: {
        count: sum((r) => r.charge.count),
        amount: String(sum((r) => Number(r.charge.amount))),
      },
      redeem: {
        count: sum((r) => r.redeem.count),
        amount: String(sum((r) => Number(r.redeem.amount))),
      },
      fee: String(totalFee),
      effectiveRateBps: totalGross ? Math.round((totalFee / totalGross) * 10_000) : null,
      promotionDiscount: String(sum((r) => Number(r.promotionDiscount))),
      failedCount: totalFailed,
      completionRateBps: Math.round(
        (totalCount / (totalCount + totalFailed)) * 10_000,
      ),
      reconciliationRequired: { count: 1, amount: '45000' },
    },
  }
}

function partnerLimitedPolicies(
  params: DashboardPeriodParams,
): PartnerDashboardLimitedPolicies {
  const g = generator(params, 'partner-limited')
  return {
    ...periodMeta(params),
    items: [
      {
        policyId: 'fp-1002',
        partnerId: 'p-0001',
        partnerName: '에이샵',
        target: 'CHARGE',
        rateBps: 30,
        contractRates: { CHARGE: 60 },
        effectiveFrom: addDaysIso(-8),
        effectiveTo: addDaysIso(22),
        remainingDays: 23,
        reason: '연말 충전 프로모션 — 영업팀 요청 (12월 한정)',
        fee: String(g.n(4_200)),
        cost: String(g.n(3_630)),
        unknownCount: 0,
        effect: {
          during: { count: 260, amount: '7800000' },
          before: { count: 190, amount: '5650000' },
        },
      },
      {
        policyId: 'fp-3002',
        partnerId: 'p-0003',
        partnerName: '씨스토어',
        target: 'ALL',
        rateBps: 0,
        contractRates: { CHARGE: 60, REDEEM: null },
        effectiveFrom: addDaysIso(-20),
        effectiveTo: addDaysIso(3),
        remainingDays: 4,
        reason: '신규 제휴 첫 달 수수료 면제',
        fee: '0',
        cost: String(g.n(1_100)),
        unknownCount: 2,
        effect: {
          during: { count: 40, amount: '1200000' },
          before: { count: 0, amount: '0' },
        },
      },
    ],
  }
}

async function run<T>(name: string, build: () => T): Promise<T> {
  await delay(250 + Math.random() * 350)
  failIfRequested(name)
  return build()
}

export const dashboardsMockApi = {
  getMemberSummary: (params: DashboardPeriodParams) =>
    run('summary', () => memberSummary(params)),
  getMemberLive: () => run('live', memberLive),
  getMemberHealth: (params: DashboardPeriodParams) =>
    run('health', () => memberHealth(params)),
  getMemberBreakdowns: (params: DashboardPeriodParams) =>
    run('breakdowns', () => memberBreakdowns(params)),
  getMemberSeries: (params: DashboardSeriesParams) =>
    run('series', () => memberSeries(params)),
  getMemberTop: (
    params: DashboardPeriodParams & { rank: MemberTopRank; limit?: number },
  ) => run('top', () => memberTop(params)),
  getPartnerSummary: (params: DashboardPeriodParams & { partnerId?: string }) =>
    run('summary', () => partnerSummary(params)),
  getPartnerIntegrity: () => run('integrity', partnerIntegrity),
  getPartnerReceivables: () => run('receivables', partnerReceivables),
  getPartnerJobs: () => run('jobs', partnerJobs),
  getPartnerSeries: (params: DashboardSeriesParams & { partnerId?: string }) =>
    run('series', () => partnerSeries(params)),
  getPartnerRanking: (
    params: DashboardPeriodParams & { sort?: PartnerRankingSort },
  ) => run('ranking', () => partnerRanking(params)),
  getPartnerLimitedPolicies: (params: DashboardPeriodParams) =>
    run('limited', () => partnerLimitedPolicies(params)),
}
