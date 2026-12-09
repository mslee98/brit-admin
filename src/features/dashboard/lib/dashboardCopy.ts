import {
  disputeReasonLabel,
  disputeResolutionLabel,
} from '@/features/inbox/disputeCopy'
import { formatSeconds } from '@/features/p2p/lib/p2pCopy'
import type { DisputeResolution } from '@/shared/types/disputes'
import type {
  DashboardCheckLevel,
  DashboardPeriod,
  DashboardSignalLevel,
  DashboardSignalUnit,
  MemberHealthSignal,
  MemberHealthSignalId,
  MemberTopRank,
  PartnerIntegrityCheckId,
  PartnerRankingSort,
  SignalBound,
} from '@/shared/types/dashboard'
import type { FeeSettlementCycle } from '@/shared/types/partner'

/** 대시보드 화면 글자 — 원문 enum을 보여주지 않는다 */

export const dashboardLabels = {
  pageTitle: '대시보드',
  tabMembers: '회원',
  tabPartners: '업체',
  refreshHint: '1분마다 갱신',
  inProgress: '진행 중',
  inProgressHint:
    '아직 끝나지 않은 기간이에요. 직전 기간은 끝까지 센 값이라 증감이 낮게 보일 수 있어요.',
  nowBasis: '지금 기준',
  mockNotice:
    '샘플 데이터예요. 실제 집계가 아니며, 기간을 바꾸면 값이 달라지는 것만 확인할 수 있어요.',
  partnerForbiddenTitle: '리더·시스템 관리자만 볼 수 있어요',
  partnerForbiddenDescription:
    '업체 수익·요율은 리더 또는 시스템 관리자 권한이 필요해요.',
  sectionError: '이 영역을 불러오지 못했어요',
  noData: '이 기간에는 없어요',
  allClear: '이상 없어요',
  view: '보기',
  reference: '참고',
} as const

export const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: 'ALL', label: '누적' },
  { value: 'MONTH', label: '월' },
  { value: 'WEEK', label: '주' },
  { value: 'DAY', label: '일' },
]

// ───────────── 신호·감시 ─────────────

const SIGNAL_LABELS: Record<MemberHealthSignalId, string> = {
  MATCH_SUCCESS_RATE: '매칭 성공률',
  DEMAND_SUPPLY_RATIO: '수요/공급',
  SELLER_ACCEPT_RATE: '판매자 수락률',
  PAYMENT_TIMEOUT_RATE: '입금 기한 초과율',
  DISPUTE_RATE: '분쟁률',
  TRADE_DURATION_MEDIAN: '거래 시간 (중앙값)',
  TRANSFER_STUCK: 'Coin 이전 30분 넘게 멈춤',
}

export function signalLabel(id: MemberHealthSignalId): string {
  return SIGNAL_LABELS[id]
}

/** 비율(bps) → "64%" · "2.7%" */
export function formatPercentBps(bps: number | null | undefined): string {
  if (bps == null) return '—'
  const pct = bps / 100
  return `${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`
}

/** 배수(bps, 10000 = 1배) → "2.5배" */
function formatTimesBps(bps: number): string {
  const times = bps / 10_000
  return `${Number.isInteger(times) ? times : times.toFixed(1)}배`
}

/** 초 → "18분" · "3시간 10분" */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—'
  const rounded = Math.round(seconds)
  if (rounded < 3600) return formatSeconds(rounded)
  const hours = Math.floor(rounded / 3600)
  const minutes = Math.round((rounded % 3600) / 60)
  return minutes ? `${hours}시간 ${minutes}분` : `${hours}시간`
}

/** 신호 값 표기 — 단위별 */
export function formatSignalValue(signal: MemberHealthSignal): string {
  if (signal.value == null) return '—'
  if (signal.id === 'DEMAND_SUPPLY_RATIO') return formatTimesBps(signal.value)
  return formatUnitValue(signal.unit, signal.value)
}

function formatUnitValue(unit: DashboardSignalUnit, value: number): string {
  switch (unit) {
    case 'BPS':
      return formatPercentBps(value)
    case 'SECONDS':
      return formatDuration(value)
    case 'COUNT':
      return `${value.toLocaleString('ko-KR')}건`
  }
}

function describeBound(
  signal: MemberHealthSignal,
  bound: SignalBound,
): string | null {
  const fmt = (v: number) =>
    signal.id === 'DEMAND_SUPPLY_RATIO'
      ? formatTimesBps(v)
      : formatUnitValue(signal.unit, v)
  if (bound.min != null && bound.max != null) {
    return `${fmt(bound.min)}~${fmt(bound.max)} 밖`
  }
  if (bound.min != null) return `${fmt(bound.min)} 미만`
  if (bound.max != null) {
    return signal.unit === 'COUNT' && bound.max === 0
      ? '1건 이상'
      : `${fmt(bound.max)} 초과`
  }
  if (bound.maxRatioToPreviousBps != null) {
    return `직전 대비 +${formatPercentBps(bound.maxRatioToPreviousBps - 10_000)} 초과`
  }
  return null
}

/** 기준 설명 — "주의 70% 미만 · 위험 50% 미만" */
export function signalThresholdText(signal: MemberHealthSignal): string {
  const out: string[] = []
  const warning = signal.threshold.warning
    ? describeBound(signal, signal.threshold.warning)
    : null
  const critical = signal.threshold.critical
    ? describeBound(signal, signal.threshold.critical)
    : null
  if (warning) out.push(`주의 ${warning}`)
  if (critical) out.push(`위험 ${critical}`)
  return out.join(' · ')
}

export function signalLevelLabel(level: DashboardSignalLevel): string {
  switch (level) {
    case 'OK':
      return '정상'
    case 'WARNING':
      return '주의'
    case 'CRITICAL':
      return '위험'
  }
}

const INTEGRITY_LABELS: Record<PartnerIntegrityCheckId, string> = {
  FEE_MISSING: '수수료가 안 붙은 완료 건',
  NO_POLICY_NOW: '지금 적용 정책 없음',
  NO_POLICY_SOON: '7일 안에 적용 정책 없어짐',
  CALC_MISMATCH: '수수료 계산이 정책과 다름',
  ZERO_RATE_CONTRACT: '0% 계약 정책',
  SHADOWED_POLICY: '다른 정책에 가려진 기간 한정 정책',
  LIMITED_ABOVE_CONTRACT: '계약보다 높은 기간 한정 정책',
  LIMITED_ENDING_SOON: '곧 끝나는 기간 한정 정책',
}

export function integrityCheckLabel(id: PartnerIntegrityCheckId): string {
  return INTEGRITY_LABELS[id]
}

/** 감시 등급 → 신호 등급 (같은 목록 컴포넌트로 그린다) */
export function checkLevelToSignal(
  level: DashboardCheckLevel,
  count: number,
): DashboardSignalLevel | 'INFO' {
  if (count === 0) return 'OK'
  return level
}

// ───────────── 정렬·순위 ─────────────

export const RANKING_SORT_OPTIONS: Array<{
  value: PartnerRankingSort
  label: string
}> = [
  { value: 'FEE', label: '수수료' },
  { value: 'GROSS', label: '원금' },
  { value: 'FAILURE_RATE', label: '실패율' },
  { value: 'DISCOUNT', label: '할인' },
]

export const TOP_RANK_OPTIONS: Array<{ value: MemberTopRank; label: string }> = [
  { value: 'BUY', label: '구매' },
  { value: 'SELL', label: '판매' },
  { value: 'DISPUTE', label: '분쟁' },
  { value: 'CANCEL', label: '취소' },
]

/** 순위 기준이 건수인지 (분쟁·취소) — 금액 기준이면 금액 열을 앞에 */
export function isCountRank(rank: MemberTopRank): boolean {
  return rank === 'DISPUTE' || rank === 'CANCEL'
}

export function settlementCycleLabel(
  cycle: FeeSettlementCycle | null,
): string {
  switch (cycle) {
    case 'DAILY':
      return '매일'
    case 'WEEKLY':
      return '매주'
    case 'MONTHLY':
      return '매달'
    case null:
      return '정하지 않음'
  }
}

// ───────────── 사유·결말 (M5) ─────────────

const UNKNOWN_KEY = 'UNKNOWN'
const UNKNOWN_LABEL = '사유 없음'

const MATCH_FAILURE_LABELS: Record<string, string> = {
  NO_ELIGIBLE_SELL_ORDER: '맞는 판매 주문 없음',
  MAX_REMATCH_EXCEEDED: '재매칭 횟수 초과',
  SELLER_BANK_ACCOUNT_UNAVAILABLE: '판매자 계좌 사용 불가',
}

const SELLER_REJECTION_LABELS: Record<string, string> = {
  NOT_AVAILABLE_NOW: '지금 거래 어려움',
  AMOUNT_NOT_PREFERRED: '금액이 맞지 않음',
  OTHER: '기타',
}

const REQUEST_OUTCOME_LABELS: Record<string, string> = {
  ACCEPTED: '수락',
  REJECTED: '거절',
  EXPIRED: '응답 시간 초과',
  CANCELLED_BY_BUYER: '구매자 취소',
  PENDING_SELLER: '응답 대기 중',
}

const TRADE_ORIGIN_LABELS: Record<string, string> = {
  MATCHING: '자동 매칭',
  MARKET: '거래소',
  LEGACY: '이전 방식 (요청 없음)',
}

export type BreakdownKind =
  | 'tradeCancellationReasons'
  | 'disputeReasons'
  | 'disputeResolutions'
  | 'matchFailureReasons'
  | 'sellerRejectionReasons'
  | 'tradeRequestOutcomes'
  | 'tradeOrigins'

export const BREAKDOWN_TABS: Array<{ id: BreakdownKind; label: string }> = [
  { id: 'matchFailureReasons', label: '매칭 실패' },
  { id: 'sellerRejectionReasons', label: '판매자 거절' },
  { id: 'tradeRequestOutcomes', label: '요청 결말' },
  { id: 'tradeCancellationReasons', label: '거래 취소' },
  { id: 'disputeReasons', label: '분쟁 사유' },
  { id: 'disputeResolutions', label: '분쟁 결말' },
  { id: 'tradeOrigins', label: '거래 경로' },
]

function fromMap(map: Record<string, string>, key: string): string {
  return map[key] ?? '기타'
}

/** 사유·결말 키 → 라벨. 거래 취소 사유는 서버가 문자열을 그대로 주므로 그대로 보인다 */
export function breakdownKeyLabel(kind: BreakdownKind, key: string): string {
  if (key === UNKNOWN_KEY) return UNKNOWN_LABEL
  switch (kind) {
    case 'tradeCancellationReasons':
      return key
    case 'disputeReasons':
      return disputeReasonLabel(key)
    case 'disputeResolutions':
      return disputeResolutionLabel(key as DisputeResolution)
    case 'matchFailureReasons':
      return fromMap(MATCH_FAILURE_LABELS, key)
    case 'sellerRejectionReasons':
      return fromMap(SELLER_REJECTION_LABELS, key)
    case 'tradeRequestOutcomes':
      return fromMap(REQUEST_OUTCOME_LABELS, key)
    case 'tradeOrigins':
      return fromMap(TRADE_ORIGIN_LABELS, key)
  }
}

/** 진행 중 거래 단계 라벨 */
export const IN_PROGRESS_LABELS = {
  WAITING_BUYER_PAYMENT: '입금 대기',
  WAITING_SELLER_CONFIRMATION: '판매자 확인 대기',
  COIN_TRANSFERRING: 'Coin 이전 중',
} as const
