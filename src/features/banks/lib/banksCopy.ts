export const bankLabels = {
  pageTitle: '은행',
  pageDescription:
    '회원가입·계좌 등록에 쓰이는 은행 기준정보를 관리해요.',
  listNotice:
    '목록은 리더와 시스템 관리자만 볼 수 있어요. 바꾸려면 시스템 관리자여야 해요. 비활성은 삭제가 아니에요.',
  readOnlyNotice:
    '조회만 할 수 있어요. 등록·수정·활성 상태는 시스템 관리자만 바꿀 수 있어요.',
  createCta: '은행 등록',
  emptyNoPermissionTitle: '이 목록을 볼 권한이 없어요',
  emptyNoPermissionDescription:
    '리더이거나 시스템 관리자인 계정으로 다시 로그인해 주세요.',
  emptyForbiddenTitle: '권한이 없어요',
  emptyForbiddenDescription: '은행 목록을 볼 수 없어요.',
  emptyNotFoundTitle: '은행을 찾을 수 없어요',
  metricAll: '전체',
  metricActive: '활성',
  metricInactive: '비활성',
  filterStatusAll: '상태 전체',
  colBank: '은행',
  colCode: '코드',
  colMaintenance: '일일 점검',
  colSort: '순서',
  colStatus: '상태',
  colUpdated: '수정',
  tabSummary: '요약',
  tabMaintenance: '점검 안내',
  actionsTitle: '관리 작업',
  actionsDescription:
    '영향을 확인한 뒤 사유를 적고, 마지막으로 한 번 더 확인해요.',
  codeImmutableHint:
    '은행 코드는 바꿀 수 없어요. 잘못됐다면 비활성 후 새로 등록해요.',
  maintenanceAdvisory:
    '점검 정보는 사용자 안내용이에요. 거래를 자동으로 막지 않아요.',
  iconRequiredHint: '활성화하려면 아이콘 키와 SVG 파일명을 먼저 등록해요.',
} as const

export function bankStatusLabel(isActive: boolean): string {
  return isActive ? '활성' : '비활성'
}

export function formatDailyMaintenance(
  start: string | null,
  end: string | null,
): string {
  if (!start || !end) return '—'
  const s = start.slice(0, 5)
  const e = end.slice(0, 5)
  return `${s}–${e}`
}

export type BankActionCopy = {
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
}

export const bankActionCopy = {
  create: {
    drawerTitle: '은행 등록',
    drawerDescription:
      '등록 직후엔 비활성이에요. 정보와 아이콘을 확인한 뒤 활성화해요.',
    outcomes: [
      '은행이 비활성 상태로 등록돼요',
      '사용자 화면에는 바로 노출되지 않아요',
      '활성화하면 가입·계좌 등록에서 선택할 수 있어요',
    ],
    outcomeTone: 'neutral',
    nextLabel: '확인으로',
    confirmTitle: '이 은행을 등록할까요?',
    confirmDescription: '등록 직후엔 비활성이에요.',
    confirmLabel: '등록하기',
    successToast: '은행을 등록했어요.',
  },
  update: {
    drawerTitle: '은행 정보 수정',
    drawerDescription: '이름·아이콘·점검 안내·노출 순서를 바꿔요. 코드는 바꿀 수 없어요.',
    outcomes: [
      '바꾼 내용이 바로 반영돼요',
      '활성/비활성 상태는 그대로예요',
      '은행 코드는 바뀌지 않아요',
    ],
    outcomeTone: 'neutral',
    nextLabel: '확인으로',
    confirmTitle: '은행 정보를 수정할까요?',
    confirmDescription: '바꾼 내용이 바로 반영돼요.',
    confirmLabel: '수정하기',
    successToast: '은행 정보를 수정했어요.',
  },
  activate: {
    drawerTitle: '은행 활성화',
    drawerDescription: '사용자 은행 목록에 노출되고, 신규 계좌로 선택할 수 있어요.',
    outcomes: [
      '사용자 은행 목록에 노출돼요',
      '신규 계좌 등록·변경에서 선택할 수 있어요',
    ],
    outcomeTone: 'neutral',
    nextLabel: '확인으로',
    confirmTitle: '이 은행을 활성화할까요?',
    confirmDescription: '사용자 화면에 바로 노출돼요.',
    confirmLabel: '활성화',
    successToast: '은행을 활성화했어요.',
  },
  deactivate: {
    drawerTitle: '은행 비활성화',
    drawerDescription:
      '신규 선택만 막아요. 기존 계좌와 진행 중 거래는 그대로예요.',
    outcomes: [
      '신규 가입·계좌 등록에서 선택할 수 없어요',
      '기존 ACTIVE 계좌는 유지돼요',
      '진행 중 거래의 계좌 정보는 유지돼요',
      '삭제되지 않아요. 나중에 다시 켤 수 있어요',
    ],
    outcomeTone: 'danger',
    nextLabel: '확인으로',
    confirmTitle: '이 은행을 비활성화할까요?',
    confirmDescription: '기존 계좌·거래는 그대로예요.',
    confirmLabel: '비활성화',
    successToast: '은행을 비활성화했어요.',
    danger: true,
  },
} as const satisfies Record<string, BankActionCopy>
