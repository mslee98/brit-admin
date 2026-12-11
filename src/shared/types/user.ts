/** Aligned with brit-api UserStatus */
export type UserStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'WITHDRAWN'
  | 'REJECTED'

/** Aligned with brit-api UserRole */
export type UserRole = 'USER' | 'ADMIN' | 'SYS_ADMIN'

export type GenderCode = 'M' | 'F'

export type MobileCarrier =
  | 'SKT'
  | 'KT'
  | 'LGU'
  | 'SKT_MVNO'
  | 'KT_MVNO'
  | 'LGU_MVNO'

export type UserBankAccountStatus =
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'RETIRED'
  | 'CLOSED'
  | 'REJECTED'

export type WalletStatus = 'NORMAL' | 'LOCKED' | 'RESTRICTED'

/** AdminUserListItemDto */
export type AdminUserListItem = {
  id: string
  loginId: string
  phoneE164: string
  status: UserStatus
  registrationSubmittedAt: string
  lastLoginAt: string | null
  name: string
  nickname: string | null
  /** ACTIVE 계좌 status. 없으면 가입 PENDING, 없으면 null */
  bankStatus: UserBankAccountStatus | null
  walletStatus: WalletStatus
  pendingBankAccountChange: boolean
}

/** AdminUserDetailDto */
export type AdminUserDetail = AdminUserListItem & {
  /** 전체 주민등록번호 `000000-0000000` — 관리자 API 전용 (모든 관리자에게 공개, 2026-12-08) */
  residentRegistrationNumber: string
  residentRegistrationNumberMasked: string
  birthDate: string
  genderCode: GenderCode
  mobileCarrier: MobileCarrier
  approvedAt: string | null
  approvedByUserId: string | null
  rejectedAt: string | null
  rejectionReason: string | null
  suspendedAt: string | null
  suspensionReason: string | null
  suspendedByUserId: string | null
  withdrawnAt: string | null
  withdrawalReason: string | null
  /** 가입 심사 중 계좌만 반려돼 재제출을 기다리면 반려 정보 */
  registrationBankRejection: RegistrationBankRejection | null
  roles?: UserRole[]
}

/** RegistrationBankRejectionDto — 계좌만 반려된 가입 심사 */
export type RegistrationBankRejection = {
  rejectionReason: string | null
  rejectedAt: string | null
}

/** UserApprovalBankAccountDto */
export type UserApprovalBankAccount = {
  id: string
  bankCode: string
  /** 전체 계좌번호 — 관리자 API 전용 (모든 관리자에게 공개, 2026-12-08) */
  accountNumber: string
  accountNumberMasked: string
  holderName: string
  status: UserBankAccountStatus
}

/** UserApprovalListItemDto */
export type UserApprovalListItem = {
  id: string
  loginId: string
  phoneE164: string
  status: UserStatus
  registrationSubmittedAt: string
  name: string
  nickname: string | null
  bankAccount: UserApprovalBankAccount | null
  /** 계좌만 반려돼 재제출을 기다리면 반려 정보 */
  bankRejection: RegistrationBankRejection | null
}

/** UserApprovalDetailDto */
export type UserApprovalDetail = UserApprovalListItem & {
  /** 전체 주민등록번호 `000000-0000000` — 관리자 API 전용 (모든 관리자에게 공개, 2026-12-08) */
  residentRegistrationNumber: string
  residentRegistrationNumberMasked: string
  birthDate: string
  genderCode: GenderCode
  mobileCarrier: MobileCarrier
  approvedAt: string | null
  approvedByUserId: string | null
  rejectedAt: string | null
  rejectionReason: string | null
}

export type ApproveRegistrationBody = {
  identityChecked: boolean
  phoneChecked: boolean
  bankAccountChecked: boolean
  holderNameMatched: boolean
  reviewReason?: string
}

export type RejectRegistrationBody = {
  identityChecked?: boolean
  phoneChecked?: boolean
  bankAccountChecked?: boolean
  holderNameMatched?: boolean
  rejectionReason: string
}

export type StatusChangeResult = {
  id: string
  status: UserStatus
}

export type UserRecentActivityType =
  | 'login'
  | 'coin_purchase'
  | 'partner_charge'
  | 'order'
  | 'dispute'
  | 'other'

export type UserRecentActivity = {
  at: string
  type: UserRecentActivityType
  label: string
  amount?: number
}

/** AdminBankAccountSummaryDto */
export type AdminBankAccountSummary = {
  id: string
  bankCode: string
  bankName: string | null
  /** 전체 계좌번호 — 관리자 API 전용 (모든 관리자에게 공개, 2026-12-08) */
  accountNumber: string
  accountNumberMasked: string
  status: UserBankAccountStatus
  holderName: string | null
  requestedAt: string | null
  replacesBankAccountId: string | null
}

/** AdminBankAccountReviewListItemDto */
export type BankAccountReviewListItem = {
  userId: string
  loginId: string
  name: string
  nickname: string | null
  bankAccountId: string
  bankCode: string
  bankName: string | null
  /** 전체 계좌번호 — 관리자 API 전용 (모든 관리자에게 공개, 2026-12-08) */
  accountNumber: string
  accountNumberMasked: string
  holderName: string
  replacesBankAccountId: string | null
  activeBankAccount: AdminBankAccountSummary | null
  requestedAt: string
}

export type BankAccountChangeResult = {
  id: string
  status: UserBankAccountStatus
  previousAccountStatus?: UserBankAccountStatus | null
}

/** AdminUserPartnerLinkDto — Embed 연결 (담당자 members와 별개) */
export type UserPartnerLinkStatus = 'ACTIVE' | 'UNLINKED'

export type AdminUserPartnerLink = {
  linkId: string
  userId: string
  userLoginId: string | null
  userName: string | null
  partnerId: string
  partnerCode: string
  partnerName: string
  partnerUserKeyMasked: string
  status: UserPartnerLinkStatus
  linkedAt: string
  unlinkedAt: string | null
}

export type UserOpsSnapshot = {
  userId: string
  bankStatus: UserBankAccountStatus
  walletStatus: WalletStatus
  /** Total held coin (string bigint) */
  totalCoin: string
  availableCoin: string
  sellableCoin: string
  lockedCoin: string
  ongoingTrades: number
  /** KRW amount for ongoing trades when known (string bigint) */
  ongoingTradeAmount: string | null
  lifetimeTrades: number
  completedTrades: number
  ongoingDisputes: number
  lifetimeDisputes: number
  cancelledTrades: number
  forceCompletedDisputes: number
  activeSessions: number
  needsPinUnlock: boolean
  bankName: string | null
  /** ACTIVE 계좌의 전체 번호 — 관리자 API 전용 */
  accountNumber: string | null
  accountNumberMasked: string | null
  activeBankAccount?: AdminBankAccountSummary | null
  pendingBankAccount?: AdminBankAccountSummary | null
  recentActivities: UserRecentActivity[]
  /** true when values come from mock / hash fallback — not production ops data */
  provisional?: boolean
}

export type { PageResult, PaginationMeta } from '@/shared/api/types'
