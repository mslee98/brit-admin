import type { UserRole, UserStatus } from '@/shared/types/user'

export type AdminRole = Extract<UserRole, 'ADMIN' | 'SYS_ADMIN'>

export type AdminListItem = {
  id: string
  loginId: string
  name: string | null
  roles: AdminRole[]
  adminLevel: number
  isLeader: boolean
  isActive: boolean
  canViewRevenue: boolean
  canViewFullIdentity: boolean
  lastLoginAt: string | null
  createdAt: string
}

export type AdminDetail = {
  id: string
  loginId: string
  name: string | null
  status: UserStatus
  roles: AdminRole[]
  adminProfile: {
    adminLevel: number
    isLeader: boolean
    canViewRevenue: boolean
    canViewFullIdentity: boolean
    isActive: boolean
  }
  activeSessionCount: number
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
}

export type AdminSearchParams = {
  keyword?: string
  role?: AdminRole | 'ALL'
  adminLevel?: number | 'ALL'
  isLeader?: boolean | 'ALL'
  isActive?: boolean | 'ALL'
  page?: number
  size?: number
}

export type RegisterAdminBody = {
  userId: string
  role: AdminRole
  adminLevel: number
  isLeader: boolean
  canViewRevenue: boolean
  canViewFullIdentity: boolean
  reason: string
}

export type UpdateAdminProfileBody = {
  adminLevel?: number
  isLeader?: boolean
  reason: string
}

export type UpdateAdminPermissionsBody = {
  canViewRevenue: boolean
  canViewFullIdentity: boolean
  reason: string
}

export type ReasonBody = {
  reason: string
}

export type RevokeAdminRoleBody = {
  role: AdminRole
  reason: string
}

export type RevokeAdminSessionsResult = {
  revokedSessionCount: number
}

export type AuditLogListItem = {
  id: string
  actor: { userId: string | null; loginId: string | null }
  actionType: string
  targetType: string
  targetId: string | null
  reason: string | null
  ipAddress: string | null
  createdAt: string
}

export type AuditLogDetail = AuditLogListItem & {
  beforeData: Record<string, unknown> | null
  afterData: Record<string, unknown> | null
}

export type AuditLogSearchParams = {
  actorUserId?: string
  actionType?: string
  targetType?: string
  targetId?: string
  page?: number
  size?: number
}
