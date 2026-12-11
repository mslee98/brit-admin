import { formatCoinAmount } from '@/shared/lib/utils'
import type {
  PartnerClientChangedField,
  PartnerClientEnvironment,
  PartnerClientProcessingModel,
  PartnerClientScopeCode,
  PartnerClientType,
  PartnerFeeAccrualStatus,
  PartnerFeeTarget,
  PartnerMemberRole,
  PartnerStatus,
  ReconPriority,
} from '@/shared/types/partner'

export const PARTNER_REASON_CATEGORIES = [
  { value: 'OPS', label: '운영' },
  { value: 'CONTRACT', label: '계약' },
  { value: 'OTHER', label: '기타' },
]

/**
 * 관리자 UI 용어 (API enum 값은 그대로 두고 화면만 한글화)
 * - 충전(CHARGE): 사용자 MS → 업체 포인트
 * - 환전(REDEEM): 업체 포인트 → 사용자 MS
 * - 연동 키(Client): 업체가 API/SDK 호출에 쓰는 식별·비밀정보
 */
export const partnerLabels = {
  pageTitle: '업체',
  pageDescription: '제휴 업체를 등록하고 담당자를 연결해요.',
  listNotice:
    '메신저·메일로 접수한 업체를 여기서 등록해요. 요약 숫자는',
  createCta: '업체 등록',
  emptyNoPermissionTitle: '권한이 없어요',
  emptyNoPermissionDescription: '업체 관리는 관리자 권한이 필요해요.',
  emptyForbiddenTitle: '접근할 수 없어요',
  emptyForbiddenDescription: '업체 목록을 볼 수 없어요.',
  emptyNotFoundTitle: '업체를 찾을 수 없어요',
  metricAll: '전체',
  metricActive: '활성',
  metricSuspended: '중지',
  metricTerminated: '종료',
  filterStatusAll: '상태 전체',
  colName: '업체',
  colCode: '코드',
  colContact: '담당자',
  colStatus: '상태',
  colUpdated: '수정',
  tabSummary: '개요',
  tabMembers: '담당자',
  tabClients: '연동 키',
  tabExchanges: '전환',
  tabFees: '수수료',
  tabAccruals: '수수료 내역',
  tabSettlement: '정산',
  accrualColStatement: '정산서',
  accrualEmptyTitle: '수수료 발생 내역이 없어요',
  accrualEmptyDescription: '충전·환전이 완료되면 정책에 따라 수수료가 쌓여요.',
  accrualReadOnlyNotice:
    '읽기 전용이에요. 수수료는 「정산」 탭의 정산서로 묶이고, 입금을 배분해 정산서를 다 채우면 정산됨으로 바뀌어요.',
  accrualFilterStatus: '수수료 상태',
  accrualColAccruedAt: '발생',
  accrualColGross: '원금',
  accrualColRate: '요율',
  accrualColFee: '수수료',
  accrualColSettledAt: '정산',
  exchangeEmptyTitle: '전환 내역이 없어요',
  exchangeEmptyDescription: '충전·환전이 발생하면 여기에 쌓여요.',
  exchangeColNumber: '전환 번호',
  exchangeColType: '유형',
  exchangeColAmount: '금액',
  exchangeColStatus: '상태',
  exchangeColRequested: '요청',
  exchangeColActions: '조치',
  exchangeReconCta: '결과 확인',
  exchangeFilterType: '유형',
  exchangeFilterStatus: '상태',
  exchangeStatusRequested: '요청됨',
  exchangeStatusLocked: '자산 잠금',
  exchangeStatusProcessing: '업체 처리 중',
  exchangeStatusCompleted: '완료',
  exchangeStatusFailed: '실패 확정',
  exchangeStatusRecon: '결과 확인 필요',
  actionsTitle: '관리 작업',
  actionsDescription:
    '영향을 확인한 뒤 사유를 적고, 마지막으로 한 번 더 확인해요.',
  codeImmutableHint:
    '업체 코드는 바꿀 수 없어요. 잘못됐다면 종료 후 새로 등록해요.',
  metricFeeRate: '현재 요율',
  metricTodayFee: '오늘 수수료',
  metricCumulativeFee: '누적 수수료',
  metricAccruedFee: '미정산 수수료',
  metricTodayCharge: '오늘 충전',
  metricTodayRedeem: '오늘 환전',
  metricNoPolicy: '정책 없음',
  dashboardHint:
    '오늘 집계는 한국 시간 자정 기준이에요. 충전은 사용자 Coin→업체 포인트, 환전은 그 반대예요.',
  exchangeCharge: '충전',
  exchangeRedeem: '환전',
  exchangeAll: '충전·환전',
  roleOwner: '대표',
  roleManager: '운영자',
  clientIssueCta: '연동 키 발급',
  clientEmptyTitle: '발급된 연동 키가 없어요',
  clientEmptyDescription: '테스트용 서버 키부터 발급해 보세요.',
  clientColId: '연동 ID',
  clientColEnv: '환경',
  clientColType: '유형',
  clientColStatus: '상태',
  clientColScopes: '권한',
  clientColAddresses: '주소',
  clientColActions: '작업',
  clientHistoryTitle: '변경 이력',
  clientRotateSecret: '비밀키 재발급',
  clientEdit: '수정',
  clientWebhookTest: '알림 테스트',
  clientEditTitle: '연동 설정 수정',
  clientEditDescription:
    '업체 도메인 이전·알림 주소 변경 때 쓰세요. 바뀐 값만 저장돼요.',
  clientUpdatedTitle: '연동 설정을 바꿨어요',
  clientRevoke: '폐기',
  clientNotice:
    '연동 ID는 SDK에 넣고, 비밀키 원문은 발급·재발급 시에만 한 번 보여요.',
  feeColTarget: '적용 대상',
  feeColRate: '요율',
  feeColFixed: '고정 수수료',
  feeColFrom: '적용 시작',
  feeColTo: '적용 종료',
  feeColStatus: '상태',
  feeColActions: '작업',
  feeEmptyDescription: '요율(%)과 적용 시작일을 정해 등록해 주세요.',
  memberActiveUserHint: '이용 중인(활성) 사용자만 연결할 수 있어요.',
} as const

export function partnerExchangeTypeLabel(
  type: 'CHARGE' | 'REDEEM' | 'ALL',
): string {
  switch (type) {
    case 'CHARGE':
      return partnerLabels.exchangeCharge
    case 'REDEEM':
      return partnerLabels.exchangeRedeem
    case 'ALL':
      return partnerLabels.exchangeAll
  }
}

export function partnerExchangeStatusLabel(status: string): string {
  switch (status) {
    case 'REQUESTED':
      return partnerLabels.exchangeStatusRequested
    case 'ASSET_LOCKED':
      return partnerLabels.exchangeStatusLocked
    case 'PARTNER_PROCESSING':
      return partnerLabels.exchangeStatusProcessing
    case 'COMPLETED':
      return partnerLabels.exchangeStatusCompleted
    case 'FAILED_CONFIRMED':
      return partnerLabels.exchangeStatusFailed
    case 'RECONCILIATION_REQUIRED':
      return partnerLabels.exchangeStatusRecon
    default:
      return status
  }
}

export function partnerExchangeStatusTone(
  status: string,
): 'neutral' | 'brand' | 'warning' | 'danger' | 'success' {
  switch (status) {
    case 'COMPLETED':
      return 'success'
    case 'RECONCILIATION_REQUIRED':
    case 'FAILED_CONFIRMED':
      return 'danger'
    case 'ASSET_LOCKED':
    case 'PARTNER_PROCESSING':
      return 'warning'
    case 'REQUESTED':
      return 'brand'
    default:
      return 'neutral'
  }
}

/** 수수료 발생 건 상태 — 미정산 / 정산 완료 / 무효 */
export function partnerFeeAccrualStatusLabel(
  status: PartnerFeeAccrualStatus | 'ALL',
): string {
  switch (status) {
    case 'ACCRUED':
      return '미정산'
    case 'SETTLED':
      return '정산 완료'
    case 'VOID':
      return '무효'
    case 'ALL':
      return '수수료 상태 전체'
  }
}

export function partnerFeeAccrualStatusTone(
  status: PartnerFeeAccrualStatus,
): 'neutral' | 'warning' | 'success' {
  switch (status) {
    case 'ACCRUED':
      return 'warning'
    case 'SETTLED':
      return 'success'
    case 'VOID':
      return 'neutral'
  }
}

/** 요율 + 고정 수수료: 0.7% · 0.7% + 100 */
export function formatFeeAccrualRate(
  feeRateBps: number,
  fixedFeeAmount: string,
): string {
  const rate = formatFeeRateBps(feeRateBps)
  return fixedFeeAmount === '0'
    ? rate
    : `${rate} + ${formatCoinAmount(fixedFeeAmount)}`
}

/** 수수료 정책의 지금 상태 — 비활성 / 예정 / 적용 기간 / 종료 */
export function partnerFeePolicyPhase(
  policy: { isActive: boolean; effectiveFrom: string; effectiveTo: string | null },
  now = Date.now(),
): { label: string; tone: 'neutral' | 'success' | 'warning' } {
  if (!policy.isActive) return { label: '비활성', tone: 'neutral' }
  if (new Date(policy.effectiveFrom).getTime() > now) {
    return { label: '예정', tone: 'warning' }
  }
  if (policy.effectiveTo && new Date(policy.effectiveTo).getTime() <= now) {
    return { label: '종료', tone: 'neutral' }
  }
  return { label: '적용 기간', tone: 'success' }
}

export function partnerFeeTargetLabel(target: PartnerFeeTarget): string {
  return partnerExchangeTypeLabel(target)
}

/** 요율 표시: 70 → 0.7% */
export function formatFeeRateBps(bps: number | null | undefined): string {
  if (bps == null) return partnerLabels.metricNoPolicy
  const pct = bps / 100
  const text =
    Number.isInteger(pct) || pct * 10 === Math.round(pct * 10)
      ? pct.toFixed(pct % 1 === 0 ? 0 : 1)
      : pct.toFixed(2)
  return `${text}%`
}

export function partnerClientEnvironmentLabel(
  env: PartnerClientEnvironment,
): string {
  switch (env) {
    case 'SANDBOX':
      return '테스트'
    case 'PRODUCTION':
      return '운영'
  }
}

export function partnerClientProcessingModelLabel(
  model: PartnerClientProcessingModel,
): string {
  switch (model) {
    case 'LEGACY_CONFIRM':
      return '업체가 결과 확정 (confirm 호출)'
    case 'BRIT_OPERATIONS':
      return 'Brit이 업체 서버 호출 (Operations)'
  }
}

export function partnerClientFieldLabel(field: PartnerClientChangedField): string {
  switch (field) {
    case 'name':
      return '이름'
    case 'webhookUrl':
      return '알림 URL'
    case 'processingModel':
      return '처리 방식'
    case 'operationsBaseUrl':
      return 'Operations URL'
    case 'scopes':
      return '권한'
    case 'origins':
      return '허용 도메인'
  }
}

export function partnerClientSecretKindLabel(
  kind: 'OPERATIONS_SIGNING_SECRET' | 'WEBHOOK_SECRET',
): string {
  return kind === 'WEBHOOK_SECRET' ? '알림 서명 키' : 'Operations 서명 키'
}

export function partnerClientTypeLabel(type: PartnerClientType): string {
  switch (type) {
    case 'SERVER':
      return '서버용'
    case 'PUBLIC_SDK':
      return '웹용'
  }
}

export function partnerClientScopeLabel(scope: PartnerClientScopeCode): string {
  switch (scope) {
    case 'USER_LINK':
      return '계정 연결'
    case 'BALANCE_READ':
      return '잔액 조회'
    case 'EXCHANGE_CHARGE':
      return '충전'
    case 'EXCHANGE_REDEEM':
      return '환전'
    case 'STATUS_READ':
      return '상태 조회'
  }
}

export type PartnerActionCopy = {
  drawerTitle: string
  drawerDescription: string
  outcomes: string[]
  outcomeTone: 'neutral' | 'warning' | 'danger'
  nextLabel: string
  confirmTitle: string
  confirmDescription: string
  confirmLabel: string
  successToast: string
  danger?: boolean
  statusTransition: string
}

export const partnerActionCopy = {
  suspend: {
    drawerTitle: '업체 중지',
    drawerDescription:
      '중지면 신규 연동·전환은 막히지만 담당자 추가는 가능해요.',
    outcomes: [
      '충전·환전 등 신규 전환이 막혀요',
      '포털 조회는 그대로예요',
      '담당자 추가·역할 변경은 가능해요',
      '나중에 다시 재개할 수 있어요',
    ],
    outcomeTone: 'warning',
    nextLabel: '확인으로',
    confirmTitle: '이 업체를 중지할까요?',
    confirmDescription: '신규 연동만 막아요. 담당자 추가는 가능해요.',
    confirmLabel: '중지',
    successToast: '업체를 중지했어요.',
    danger: false,
    statusTransition: '활성 → 중지',
  },
  resume: {
    drawerTitle: '업체 재개',
    drawerDescription: '중지 상태를 활성으로 되돌려 연동을 다시 허용해요.',
    outcomes: [
      '활성으로 돌아가 충전·환전이 다시 가능해요',
      '기존 담당자·연동 키·수수료 정책은 그대로예요',
    ],
    outcomeTone: 'neutral',
    nextLabel: '확인으로',
    confirmTitle: '이 업체를 재개할까요?',
    confirmDescription: '활성 상태로 되돌립니다.',
    confirmLabel: '재개',
    successToast: '업체를 재개했어요.',
    danger: false,
    statusTransition: '중지 → 활성',
  },
  terminate: {
    drawerTitle: '업체 종료',
    drawerDescription:
      '종료 후에는 재활성할 수 없고, 담당자를 새로 추가할 수 없어요.',
    outcomes: [
      '상태를 종료로 바꿉니다',
      '담당자 신규 연결·재배정이 불가해요',
      '역할 변경·해제는 가능해요',
      '재활성은 없어요. 필요하면 새 업체로 등록해요',
    ],
    outcomeTone: 'danger',
    nextLabel: '확인으로',
    confirmTitle: '이 업체를 종료할까요?',
    confirmDescription: '종료 후 재활성은 없어요.',
    confirmLabel: '종료',
    successToast: '업체를 종료했어요.',
    danger: true,
    statusTransition: '→ 종료',
  },
} as const satisfies Record<string, PartnerActionCopy>

export function partnerStatusLabel(status: PartnerStatus): string {
  switch (status) {
    case 'ACTIVE':
      return '활성'
    case 'SUSPENDED':
      return '중지'
    case 'TERMINATED':
      return '종료'
  }
}

export function partnerMemberRoleLabel(role: PartnerMemberRole): string {
  switch (role) {
    case 'OWNER':
      return partnerLabels.roleOwner
    case 'MANAGER':
      return partnerLabels.roleManager
  }
}

export function partnerClientStatusLabel(
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED',
): string {
  switch (status) {
    case 'ACTIVE':
      return '활성'
    case 'SUSPENDED':
      return '중지'
    case 'REVOKED':
      return '폐기'
  }
}

export const ALL_PARTNER_CLIENT_SCOPES = [
  'USER_LINK',
  'BALANCE_READ',
  'EXCHANGE_CHARGE',
  'EXCHANGE_REDEEM',
  'STATUS_READ',
] as const

export const partnerStatusTone: Record<
  PartnerStatus,
  'success' | 'warning' | 'neutral'
> = {
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  TERMINATED: 'neutral',
}

export const reconLabels = {
  pageTitle: '업체 결과 확인',
  pageDescription:
    '미확정 충전(CHARGE)을 조사하고, 외부 확정 결과만 원장에 반영해요.',
  listNotice:
    '우선순위는 업체 성공·Brit 미확정 → 결과 확인 필요 → 장기 잠금 순이에요. 증거 없는 강제 완료는 없어요.',
  detailTitle: '결과 확인 상세',
  detailNotice:
    '업체 결과가 성공·실패로 나온 전환만 확정할 수 있어요.',
  backToQueue: '결과 확인 목록',
  emptyNoPermissionTitle: '권한이 없어요',
  emptyNoPermissionDescription: '업체 결과 확인은 관리자 권한이 필요해요.',
  emptyForbiddenTitle: '접근할 수 없어요',
  emptyForbiddenDescription: '결과 확인 목록을 볼 수 없어요.',
  emptyTitle: '확인할 전환이 없어요',
  emptyDescription: '결과 확인이 필요하거나 오래 잠긴 전환이 없어요.',
  emptyNotFoundTitle: '대상을 찾을 수 없어요',
  emptyNotFoundDescription: '전환을 찾을 수 없어요.',
  metricRecon: '결과 확인 필요',
  metricLocked: '잠금 금액',
  metricOldest: '최장 대기',
  metricSucceededOpen: '업체 성공·미확정',
  metricWebhookFailed: '알림 전송 실패',
  filterPartnerId: '업체 ID',
  filterIncludeStale: '장기 잠금 포함',
  filterReconOnly: '결과 확인 필요만',
  colPriority: '우선',
  colExchange: '전환',
  colPartner: '업체',
  colAmount: '금액',
  colStatus: '상태',
  colExternal: '외부 결과',
  colJob: '자동 처리',
  colAge: '대기',
  colRequested: '요청',
  colActions: '작업',
  sectionSummary: '요약',
  sectionActions: '조치',
  sectionAttempts: '업체 호출 기록',
  sectionJob: '자동 처리',
  sectionDeliveries: '업체 알림 전송',
  sectionNotes: '운영 메모',
  remainingLocked: '잔여 잠금',
  partnerTxn: '업체 거래 ID',
  externalOrder: '외부 주문',
  intentStatus: '전환 요청 상태',
  failure: '실패 정보',
  reasonPlaceholder: '조치 사유(선택)',
  notePlaceholder: '운영 메모를 남겨 주세요',
  actionSync: '업체에 다시 조회',
  actionSettle: '업체 결과로 확정',
  actionRetryWebhook: '재전송',
  actionAddNote: '메모 저장',
  settleDisabledHint:
    '업체 결과가 성공 또는 실패로 나와야 확정할 수 있어요. 먼저 업체에 다시 조회해요.',
  attemptsEmpty: '업체 호출 기록이 없어요.',
  attemptType: '유형',
  attemptResult: '결과',
  attemptPartnerStatus: '업체 상태',
  attemptPartnerTransactionId: '업체 거래 ID',
  attemptStarted: '시작',
  jobEmpty: '자동 처리 작업이 없어요.',
  jobAttempts: '시도',
  jobNextRun: '다음 실행',
  jobError: '오류',
  deliveriesEmpty: '알림 전송 기록이 없어요.',
  deliveryUrl: '받는 주소',
  notesEmpty: '메모가 없어요.',
  toastSync: '업체에 다시 조회했어요.',
  toastSettle: '업체 결과로 확정했어요.',
  toastNote: '메모를 저장했어요.',
  toastRetry: '알림을 다시 보내도록 예약했어요.',
}

export function reconPriorityLabel(priority: ReconPriority): string {
  switch (priority) {
    case 'HIGH':
      return '높음'
    case 'MEDIUM':
      return '중간'
    case 'LOW':
      return '낮음'
  }
}

export const reconPriorityTone: Record<
  ReconPriority,
  'danger' | 'warning' | 'neutral'
> = {
  HIGH: 'danger',
  MEDIUM: 'warning',
  LOW: 'neutral',
}
