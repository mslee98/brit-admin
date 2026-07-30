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
}

/** AdminUserDetailDto */
export type AdminUserDetail = AdminUserListItem & {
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
  roles?: UserRole[]
}

/** UserApprovalBankAccountDto */
export type UserApprovalBankAccount = {
  id: string
  bankCode: string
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
}

/** UserApprovalDetailDto */
export type UserApprovalDetail = UserApprovalListItem & {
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

export type { PageResult, PaginationMeta } from '@/shared/api/types'
