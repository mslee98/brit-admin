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

export function processingReasonsFromUserStatus(
  status: UserStatus,
  extras?: {
    disputes?: number
    walletStatus?: WalletStatus
    bankStatus?: UserBankAccountStatus
  },
): string[] {
  const reasons: string[] = []
  if (status === 'PENDING') reasons.push('가입 승인 대기')
  const bankStatus = extras?.bankStatus ?? deriveBankStatus(status)
  if (bankStatus === 'PENDING_APPROVAL') {
    reasons.push('계좌 승인 대기')
  }
  if ((extras?.disputes ?? 0) > 0) reasons.push('분쟁 진행')
  if (extras?.walletStatus === 'LOCKED') reasons.push('지갑 잠금')
  if (status === 'SUSPENDED') reasons.push('세션/거래 제한')
  return reasons
}

export function userListProcessingReasons(row: AdminUserListItem): string[] {
  return processingReasonsFromUserStatus(row.status)
}

export function approvalResultLabel(user: AdminUserDetail): string {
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
