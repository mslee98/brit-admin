import type {
  PartnerSettlementAllocationStatus,
  PartnerSettlementCycle,
  PartnerSettlementDepositMethod,
  PartnerSettlementDepositStatus,
  PartnerSettlementEventAction,
  PartnerSettlementGenerationType,
  PartnerSettlementPolicy,
  PartnerSettlementPolicySource,
  PartnerSettlementStatementStatus,
  PartnerSettlementVoidReason,
  UsdtNetwork,
} from '@/shared/types/partnerSettlement'

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger'

/** 업체 정산 (AD-7 B) 화면 문구. API enum은 화면에 그대로 보이지 않게 여기서만 옮긴다. */

const CYCLE_LABELS: Record<PartnerSettlementCycle, string> = {
  DAILY: '매일',
  WEEKLY: '매주',
  MONTHLY: '매달',
  EVERY_N_DAYS: 'N일마다',
  MANUAL: '수동',
}

export function settlementCycleName(cycle: PartnerSettlementCycle | null): string {
  return cycle ? CYCLE_LABELS[cycle] : '정하지 않음'
}

export const SETTLEMENT_CYCLES = Object.keys(
  CYCLE_LABELS,
) as PartnerSettlementCycle[]

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일']

export function weekdayLabel(weekday: number): string {
  return `${WEEKDAYS[weekday - 1] ?? '?'}요일`
}

/** "매주 월요일 0시 기준 · 기간 끝 + 3일 안에 입금" */
export function describeSettlementPolicy(
  policy: Pick<
    PartnerSettlementPolicy,
    | 'cycle'
    | 'weekday'
    | 'monthDay'
    | 'intervalDays'
    | 'anchorDate'
    | 'cutoffHour'
    | 'paymentDueDays'
  >,
): string {
  const base = (() => {
    switch (policy.cycle) {
      case 'DAILY':
        return '매일'
      case 'WEEKLY':
        return `매주 ${weekdayLabel(policy.weekday ?? 1)}`
      case 'MONTHLY':
        return `매달 ${policy.monthDay ?? 1}일`
      case 'EVERY_N_DAYS':
        return `${policy.anchorDate ?? '?'}부터 ${policy.intervalDays ?? '?'}일마다`
      case 'MANUAL':
        return '자동으로 만들지 않음 (수동)'
    }
  })()
  if (policy.cycle === 'MANUAL') return base
  return `${base} ${policy.cutoffHour}시(한국 시간) 기준`
}

const POLICY_SOURCE_LABELS: Record<PartnerSettlementPolicySource, string> = {
  DEFAULT: '기본값',
  MIGRATED: '수수료 정책에서 옮김',
  ADMIN: '관리자 변경',
}

export function settlementPolicySourceLabel(
  source: PartnerSettlementPolicySource,
): string {
  return POLICY_SOURCE_LABELS[source]
}

const STATEMENT_STATUS: Record<
  PartnerSettlementStatementStatus,
  { label: string; tone: Tone }
> = {
  ISSUED: { label: '입금 대기', tone: 'warning' },
  PARTIALLY_PAID: { label: '일부 입금', tone: 'brand' },
  PAID: { label: '정산 완료', tone: 'success' },
  VOID: { label: '무효', tone: 'neutral' },
}

export const SETTLEMENT_STATEMENT_STATUSES = Object.keys(
  STATEMENT_STATUS,
) as PartnerSettlementStatementStatus[]

export function settlementStatementStatusLabel(
  status: PartnerSettlementStatementStatus | 'ALL',
): string {
  return status === 'ALL' ? '전체 상태' : STATEMENT_STATUS[status].label
}

export function settlementStatementStatusTone(
  status: PartnerSettlementStatementStatus,
): Tone {
  return STATEMENT_STATUS[status].tone
}

const GENERATION_TYPES: Record<PartnerSettlementGenerationType, string> = {
  SCHEDULED: '자동',
  MANUAL: '수동',
  INITIAL: '최초 정산',
}

export function settlementGenerationTypeLabel(
  type: PartnerSettlementGenerationType,
): string {
  return GENERATION_TYPES[type]
}

/** 늦게 발행해 실제 기한을 원래 기한보다 미뤘는지 */
export function isDueDateDeferred(statement: {
  dueAt: string
  originalDueAt: string
}): boolean {
  return statement.dueAt !== statement.originalDueAt
}

const VOID_REASONS: Record<PartnerSettlementVoidReason, string> = {
  DUPLICATE: '중복 생성',
  WRONG_PERIOD: '기간 오류',
  WRONG_AMOUNT: '금액 오류',
  OTHER: '기타',
}

export const SETTLEMENT_VOID_REASONS = Object.keys(
  VOID_REASONS,
) as PartnerSettlementVoidReason[]

export function settlementVoidReasonLabel(
  reason: PartnerSettlementVoidReason,
): string {
  return VOID_REASONS[reason]
}

export function settlementDepositMethodLabel(
  method: PartnerSettlementDepositMethod | 'ALL',
): string {
  switch (method) {
    case 'USDT':
      return 'USDT(테더)'
    case 'BANK_TRANSFER':
      return '계좌이체'
    case 'ALL':
      return '전체 수단'
  }
}

export function settlementDepositStatusLabel(
  status: PartnerSettlementDepositStatus | 'ALL',
): string {
  switch (status) {
    case 'CONFIRMED':
      return '확인됨'
    case 'CANCELED':
      return '확인 취소'
    case 'ALL':
      return '전체 상태'
  }
}

export function settlementDepositStatusTone(
  status: PartnerSettlementDepositStatus,
): Tone {
  return status === 'CONFIRMED' ? 'success' : 'neutral'
}

export function settlementAllocationStatusLabel(
  status: PartnerSettlementAllocationStatus,
): string {
  return status === 'ACTIVE' ? '유효' : '취소됨'
}

const NETWORKS: Record<UsdtNetwork, string> = {
  TRON_TRC20: 'Tron (TRC-20)',
  ETHEREUM_ERC20: 'Ethereum (ERC-20)',
  BSC_BEP20: 'BNB Smart Chain (BEP-20)',
  POLYGON: 'Polygon',
}

export const USDT_NETWORKS = Object.keys(NETWORKS) as UsdtNetwork[]

export function usdtNetworkLabel(network: UsdtNetwork | null): string {
  return network ? NETWORKS[network] : '—'
}

const EVENT_ACTIONS: Record<PartnerSettlementEventAction, string> = {
  POLICY_CHANGED: '정산 정책 변경',
  STATEMENT_CREATED: '정산서 생성',
  STATEMENT_STATUS_CHANGED: '정산서 상태 변경',
  STATEMENT_VOIDED: '정산서 무효 처리',
  DEPOSIT_RECORDED: '입금 등록',
  DEPOSIT_CANCELED: '입금 확인 취소',
  DEPOSIT_REFUND_RECORDED: '반환 기록',
  DEPOSIT_FILE_ATTACHED: '증빙 첨부',
  ALLOCATION_CREATED: '입금 배분',
  ALLOCATION_CANCELED: '배분 취소',
}

export function settlementEventActionLabel(
  action: PartnerSettlementEventAction,
): string {
  return EVENT_ACTIONS[action]
}

/** 이벤트의 from/to 상태는 정산서·입금·배분 상태 중 하나다 */
export function settlementAnyStatusLabel(status: string | null): string {
  if (!status) return '—'
  if (status in STATEMENT_STATUS) {
    return STATEMENT_STATUS[status as PartnerSettlementStatementStatus].label
  }
  if (status === 'CONFIRMED' || status === 'CANCELED') {
    return settlementDepositStatusLabel(status)
  }
  if (status === 'ACTIVE') return settlementAllocationStatusLabel(status)
  return '—'
}

/** 기간은 `[시작, 끝)` — 끝 시각은 포함하지 않는다. "2026.12.10 00시 ~ 2026.12.11 00시" */
export function formatSettlementPeriod(start: string, end: string): string {
  const fmt = (iso: string) => {
    const d = new Date(iso)
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}시`
  }
  return `${fmt(start)} ~ ${fmt(end)}`
}
