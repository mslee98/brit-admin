import type { AdminRole } from '@/shared/types/admin'

/** 일시 중지 vs 권한 빼기 — 화면 고정 안내 */
export const ADMIN_DUTY_VS_REVOKE_HINT =
  '일시 중지는 관리 화면만 막고 다시 켤 수 있어요. 권한 빼기는 관리자 역할을 제거하며, 다시 쓰려면 관리자로 다시 올려야 해요.'

export const adminLabels = {
  pageTitle: '관리자',
  pageDescription: '누가 관리 화면에 들어올 수 있는지 보고, 권한을 조정해요.',
  listNotice:
    '목록은 리더와 시스템 관리자만 볼 수 있어요. 권한을 바꾸려면 시스템 관리자여야 해요.',
  readOnlyNotice: '조회만 할 수 있어요. 권한을 바꾸려면 시스템 관리자여야 해요.',
  promoteCta: '관리자로 올리기',
  emptyNoPermissionTitle: '이 목록을 볼 권한이 없어요',
  emptyNoPermissionDescription:
    '리더이거나 시스템 관리자인 계정으로 다시 로그인해 주세요.',
  emptyForbiddenTitle: '권한이 없어요',
  emptyForbiddenDescription: '관리자 목록을 볼 수 없어요.',
  emptyNotFoundTitle: '관리자를 찾을 수 없어요',
  metricAll: '전체',
  metricActive: '운영 중',
  metricPaused: '일시 중지',
  metricSysAdmin: '시스템 관리자',
  filterRoleAll: '전체 역할',
  filterDutyAll: '운영 상태 전체',
  filterLevelAll: '전체 등급',
  filterLeaderAll: '리더 전체',
  filterLeaderYes: '리더',
  filterLeaderNo: '일반',
  colAdmin: '관리자',
  colRole: '역할',
  colLevel: '등급',
  colLeader: '리더',
  colPerms: '조회 권한',
  colDuty: '운영 상태',
  colLastLogin: '최근 로그인',
  colCreated: '등록일',
  tabSummary: '요약',
  tabPermissions: '등급·권한',
  tabSecurity: '로그인',
  tabAudit: '변경 기록',
  checkNow: '지금 확인할 점',
  checkNone: '특별히 확인할 일은 없어요.',
  checkPaused: '관리 업무가 꺼져 있어요. 필요하면 다시 켜 주세요.',
  checkSessions: '로그인 기기가 많아요. 이상하면 강제 종료를 검토해 주세요.',
  actionsTitle: '관리 작업',
  actionsDescription: '영향을 확인한 뒤 사유를 적고, 마지막으로 한 번 더 확인해요.',
  selfPauseHint: '자기 자신의 관리 업무는 멈출 수 없어요.',
  selfRevokeHint: '자기 자신의 관리자 권한은 뺄 수 없어요.',
  selfPermissionHint: '본인 수익·신원 조회 권한은 스스로 올릴 수 없어요.',
  auditTarget: '이 사람에게 가해진 변경',
  auditActor: '이 사람이 한 일',
} as const

export function roleLabel(role: AdminRole | string): string {
  if (role === 'SYS_ADMIN') return '시스템 관리자'
  if (role === 'ADMIN') return '운영 관리자'
  return role
}

export function dutyLabel(isActive: boolean): string {
  return isActive ? '운영 중' : '일시 중지'
}

export type AdminActionCopy = {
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

export const adminActionCopy = {
  promote: {
    drawerTitle: '관리자로 올리기',
    drawerDescription:
      '이미 가입된 활성 사용자를 관리자로 올려요. 지금 로그인은 모두 끝나요.',
    outcomes: [
      '관리 화면에 로그인할 수 있게 돼요',
      '지금 로그인된 기기가 모두 로그아웃돼요',
      '관리자 전용 화면에서 다시 로그인해야 해요',
    ],
    outcomeTone: 'warning',
    nextLabel: '확인으로',
    confirmTitle: '이 사용자를 관리자로 올릴까요?',
    confirmDescription: '지금 로그인은 모두 끝나요.',
    confirmLabel: '관리자로 올리기',
    successToast: '관리자로 올렸어요.',
  },
  updateProfile: {
    drawerTitle: '등급·리더 바꾸기',
    drawerDescription: '관리자 등급과 리더 여부만 바꿔요.',
    outcomes: [
      '등급·리더 정보가 바로 반영돼요',
      '수익·신원 조회 권한은 바뀌지 않아요',
      '운영 중/일시 중지 상태는 그대로예요',
    ],
    outcomeTone: 'neutral',
    nextLabel: '확인으로',
    confirmTitle: '등급과 리더 여부를 바꿀까요?',
    confirmDescription: '바꾼 내용이 바로 반영돼요.',
    confirmLabel: '바꾸기',
    successToast: '등급·리더를 바꿨어요.',
  },
  updatePermissions: {
    drawerTitle: '수익·신원 조회 권한',
    drawerDescription: '조회 권한을 바꾼 뒤, 대상은 다시 로그인해야 해요.',
    outcomes: [
      '수익·신원 조회 가능 여부가 바뀌어요',
      '지금 로그인된 기기가 모두 로그아웃돼요',
      '다시 로그인해야 새 권한이 적용돼요',
    ],
    outcomeTone: 'warning',
    nextLabel: '확인으로',
    confirmTitle: '조회 권한을 바꿀까요?',
    confirmDescription: '대상 관리자는 다시 로그인해야 해요.',
    confirmLabel: '권한 바꾸기',
    successToast: '조회 권한을 바꿨어요.',
  },
  deactivate: {
    drawerTitle: '관리 업무 일시 중지',
    drawerDescription:
      '관리 화면만 막아요. 일반 사용자 계정과 관리자 역할은 그대로예요.',
    outcomes: [
      '관리 화면 로그인이 막혀요',
      '지금 로그인된 기기가 모두 로그아웃돼요',
      '일반 사용자 계정은 그대로예요',
      '나중에 다시 켤 수 있어요',
    ],
    outcomeTone: 'danger',
    nextLabel: '확인으로',
    confirmTitle: '관리 업무만 멈출까요?',
    confirmDescription: '사용자 계정은 그대로예요. 다시 켤 수 있어요.',
    confirmLabel: '일시 중지',
    successToast: '관리 업무를 멈췄어요.',
    danger: true,
  },
  activate: {
    drawerTitle: '관리 업무 다시 켜기',
    drawerDescription:
      '사용자 계정이 활성이고 관리자 역할이 남아 있을 때만 켤 수 있어요.',
    outcomes: [
      '관리 화면에 다시 들어올 수 있어요',
      '등급·조회 권한은 이전과 같아요',
    ],
    outcomeTone: 'neutral',
    nextLabel: '확인으로',
    confirmTitle: '관리 업무를 다시 켤까요?',
    confirmDescription: '대상 관리자가 다시 관리 화면에 들어올 수 있어요.',
    confirmLabel: '다시 켜기',
    successToast: '관리 업무를 다시 켰어요.',
  },
  revokeRole: {
    drawerTitle: '관리자 권한 빼기',
    drawerDescription:
      '관리자 역할을 빼요. 프로필과 변경 기록은 남고, 다시 쓰려면 다시 올려야 해요.',
    outcomes: [
      '관리자 권한이 제거돼요',
      '지금 로그인된 기기가 모두 로그아웃돼요',
      '일반 사용자 계정은 그대로예요',
      '다시 쓰려면 관리자로 다시 올려야 해요',
    ],
    outcomeTone: 'danger',
    nextLabel: '확인으로',
    confirmTitle: '관리자 권한을 뺄까요?',
    confirmDescription: '다시 쓰려면 관리자로 다시 올려야 해요.',
    confirmLabel: '권한 빼기',
    successToast: '관리자 권한을 뺐어요.',
    danger: true,
  },
  revokeSessions: {
    drawerTitle: '로그인 강제 종료',
    drawerDescription: '대상 관리자의 로그인 기기를 모두 끝내요.',
    outcomes: [
      '지금 로그인된 기기가 모두 로그아웃돼요',
      '관리자 역할과 운영 상태는 그대로예요',
      '다시 로그인해야 관리 화면에 들어올 수 있어요',
    ],
    outcomeTone: 'danger',
    nextLabel: '확인으로',
    confirmTitle: '모든 기기에서 로그아웃시킬까요?',
    confirmDescription: '대상 관리자는 다시 로그인해야 해요.',
    confirmLabel: '모두 로그아웃',
    successToast: '로그인 기기를 끝냈어요.',
    danger: true,
  },
} as const satisfies Record<string, AdminActionCopy>

export function revokeSessionsSuccessToast(count: number): string {
  return `로그인 기기 ${count}대를 끝냈어요.`
}
