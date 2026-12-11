import type {
  AdminUserDetail,
  AdminUserListItem,
  UserBankAccountStatus,
  UserStatus,
  WalletStatus,
} from '@/shared/types/user'

/** Derive bank status when list API does not yet return it. Mark as provisional in UI. */
export function deriveBankStatus(
  status: UserStatus,
): UserBankAccountStatus {
  if (status === 'PENDING') return 'PENDING_APPROVAL'
  if (status === 'REJECTED') return 'REJECTED'
  if (status === 'SUSPENDED') return 'SUSPENDED'
  if (status === 'WITHDRAWN') return 'CLOSED'
  return 'ACTIVE'
}

export function deriveWalletStatus(status: UserStatus): WalletStatus {
  if (status === 'SUSPENDED') return 'LOCKED'
  if (status === 'PENDING' || status === 'REJECTED') return 'RESTRICTED'
  return 'NORMAL'
}

export function reviewWorkLabel(status: UserStatus): string {
  if (status === 'PENDING') return '심사대기'
  if (status === 'REJECTED') return '반려됨'
  if (status === 'ACTIVE' || status === 'SUSPENDED') return '심사완료'
  if (status === 'WITHDRAWN') return '탈퇴'
  return status
}

export function reviewWorkTone(
  status: UserStatus,
): 'neutral' | 'brand' | 'success' | 'warning' | 'danger' {
  if (status === 'PENDING') return 'warning'
  if (status === 'REJECTED') return 'danger'
  if (status === 'ACTIVE' || status === 'SUSPENDED') return 'success'
  return 'neutral'
}

export type UserProcessingAction =
  | { kind: 'tab'; tab: 'accountReview' | 'disputes' | 'coin' | 'security' }
  | { kind: 'action'; action: 'unsuspend' }

export type UserProcessingItem = {
  id: string
  label: string
  action: UserProcessingAction
}

export function processingItemsFromUserStatus(
  status: UserStatus,
  extras?: {
    disputes?: number
    walletStatus?: WalletStatus
    bankStatus?: UserBankAccountStatus
    /** 계좌 변경 신청(PENDING + replaces) — deriveBankStatus로 흉내 내지 않음 */
    pendingBankAccountChange?: boolean
    /** 가입 심사 중 계좌만 반려돼 사용자 재제출을 기다림 */
    awaitingBankResubmission?: boolean
  },
): UserProcessingItem[] {
  const items: UserProcessingItem[] = []
  if (status === 'PENDING') {
    items.push({
      id: 'join-pending',
      label: extras?.awaitingBankResubmission
        ? '계좌 반려 · 사용자 재제출 대기'
        : '가입 승인 대기',
      action: { kind: 'tab', tab: 'accountReview' },
    })
  }
  if (extras?.pendingBankAccountChange) {
    items.push({
      id: 'bank-pending',
      label: '계좌 승인 대기',
      action: { kind: 'tab', tab: 'accountReview' },
    })
  }
  if ((extras?.disputes ?? 0) > 0) {
    items.push({
      id: 'dispute',
      label: '분쟁 진행',
      action: { kind: 'tab', tab: 'disputes' },
    })
  }
  if (extras?.walletStatus === 'LOCKED') {
    items.push({
      id: 'wallet-locked',
      label: '지갑 잠금',
      action: { kind: 'tab', tab: 'coin' },
    })
  }
  if (status === 'SUSPENDED') {
    items.push({
      id: 'suspended',
      label: '로그인·거래 제한',
      action: { kind: 'action', action: 'unsuspend' },
    })
  }
  return items
}

export function processingReasonsFromUserStatus(
  status: UserStatus,
  extras?: {
    disputes?: number
    walletStatus?: WalletStatus
    bankStatus?: UserBankAccountStatus
    pendingBankAccountChange?: boolean
    awaitingBankResubmission?: boolean
  },
): string[] {
  return processingItemsFromUserStatus(status, extras).map((item) => item.label)
}

export function userListProcessingReasons(row: AdminUserListItem): string[] {
  return processingReasonsFromUserStatus(row.status, {
    walletStatus: row.walletStatus,
    bankStatus: row.bankStatus ?? undefined,
    pendingBankAccountChange: row.pendingBankAccountChange,
    // 가입 대기인데 계좌 상태가 없으면 가입 계좌가 반려된 경우뿐이다(API 상세와 같은 판단)
    awaitingBankResubmission: row.status === 'PENDING' && row.bankStatus == null,
  })
}

export type TradeEligibility = {
  label: '가능' | '제한' | '불가'
  tone: 'success' | 'warning' | 'danger' | 'neutral'
  reasons: string[]
}

/** 요약 「거래 자격」— 회원·계좌·지갑·분쟁을 한 줄로 압축 */
export function deriveTradeEligibility(input: {
  status: UserStatus
  bankStatus: UserBankAccountStatus
  walletStatus: WalletStatus
  ongoingDisputes?: number
}): TradeEligibility {
  const { status, bankStatus, walletStatus, ongoingDisputes = 0 } = input
  const reasons: string[] = []

  if (status === 'WITHDRAWN') {
    return { label: '불가', tone: 'neutral', reasons: ['탈퇴 회원'] }
  }
  if (status === 'REJECTED') {
    return { label: '불가', tone: 'danger', reasons: ['가입 반려'] }
  }
  if (status === 'PENDING') {
    return { label: '불가', tone: 'warning', reasons: ['가입 승인 대기'] }
  }
  if (bankStatus === 'PENDING_APPROVAL') {
    reasons.push('계좌 승인 대기')
  }
  if (bankStatus === 'REJECTED' || bankStatus === 'CLOSED') {
    return {
      label: '불가',
      tone: 'danger',
      reasons: [
        bankStatus === 'REJECTED' ? '계좌 반려' : '계좌 해지',
      ],
    }
  }
  if (status === 'SUSPENDED') reasons.push('이용 정지')
  if (walletStatus === 'LOCKED') reasons.push('지갑 잠금')
  if (walletStatus === 'RESTRICTED') reasons.push('지갑 제한')
  if (bankStatus === 'SUSPENDED' || bankStatus === 'RETIRED') {
    reasons.push(
      bankStatus === 'SUSPENDED' ? '계좌 정지' : '계좌 은퇴',
    )
  }
  if (ongoingDisputes > 0) reasons.push(`분쟁 ${ongoingDisputes}건`)

  if (reasons.length > 0) {
    return { label: '제한', tone: 'warning', reasons }
  }
  return { label: '가능', tone: 'success', reasons: [] }
}

export function approvalResultLabel(user: AdminUserDetail): string {
  if (user.status === 'PENDING' && user.registrationBankRejection) {
    return '계좌 반려 · 재제출 대기'
  }
  if (user.status === 'PENDING') return '심사 대기'
  if (user.status === 'REJECTED') return '반려'
  if (user.approvedAt) return '승인'
  return user.status
}

/** KPI / summary friendly bank status (ACTIVE → 정상) */
export function bankStatusDisplayLabel(status: UserBankAccountStatus): string {
  if (status === 'ACTIVE') return '정상'
  if (status === 'PENDING_APPROVAL') return '승인대기'
  if (status === 'SUSPENDED') return '정지'
  if (status === 'RETIRED') return '은퇴'
  if (status === 'CLOSED') return '해지'
  if (status === 'REJECTED') return '반려'
  return status
}
