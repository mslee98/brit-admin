/** Aligned with brit-api UserStatus */
export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN'

/** Aligned with brit-api UserRoleType */
export type UserRole =
  | 'CONSUMER'
  | 'PARTNER_MEMBER'
  | 'PARTNER_ADMIN'
  | 'CS_OPERATOR'
  | 'DISPUTE_OPERATOR'
  | 'PLATFORM_ADMIN'

export const USER_ROLES: UserRole[] = [
  'CONSUMER',
  'PARTNER_MEMBER',
  'PARTNER_ADMIN',
  'CS_OPERATOR',
  'DISPUTE_OPERATOR',
  'PLATFORM_ADMIN',
]

export const OPERATOR_ROLES: UserRole[] = [
  'CS_OPERATOR',
  'DISPUTE_OPERATOR',
  'PARTNER_ADMIN',
  'PLATFORM_ADMIN',
]

/** Admin-facing customer view — fields from brit-api User + Profile */
export type Customer = {
  id: string
  loginId: string
  phoneE164: string
  status: UserStatus
  lastLoginAt: string | null
  name: string
  nickname: string
  roles: UserRole[]
  tagIds: string[]
  memo: string
  createdAt: string
}
