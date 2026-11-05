import type {
  PartnerClientEnvironment,
  PartnerClientScopeCode,
  PartnerClientType,
  PartnerFeeTarget,
  PartnerMemberRole,
  PartnerStatus,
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
  tabFees: '수수료',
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
    '충전·환전·수수료 집계는 세계표준시(UTC) 날짜 기준이에요. 한국 시간보다 하루가 다르게 보일 수 있어요. 충전은 사용자 Coin→업체 포인트, 환전은 그 반대예요.',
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
  clientColActions: '작업',
  clientRotateSecret: '비밀키 재발급',
  clientRevoke: '폐기',
  clientNotice:
    '연동 ID는 SDK에 넣고, 비밀키 원문은 발급·재발급 시에만 한 번 보여요.',
  feeColTarget: '적용 대상',
  feeColRate: '요율',
  feeColFixed: '고정 수수료',
  feeColFrom: '적용 시작',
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
