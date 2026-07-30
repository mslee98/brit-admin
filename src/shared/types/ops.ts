export type Macro = {
  id: string
  title: string
  body: string
  updatedAt: string
}

export type Tag = {
  id: string
  name: string
  color: 'brand' | 'success' | 'warning' | 'danger' | 'secondary'
}

export type PermissionKey =
  | 'inbox.read'
  | 'inbox.reply'
  | 'users.read'
  | 'users.edit'
  | 'ops.macros'
  | 'ops.tags'
  | 'ops.roles'

/** Internal staff roles for ops matrix (not brit-api UserRole) */
export type StaffRole =
  | 'CS_OPERATOR'
  | 'DISPUTE_OPERATOR'
  | 'ADMIN'
  | 'SYS_ADMIN'

export type RolePermission = {
  role: StaffRole
  permissions: Record<PermissionKey, boolean>
}

export const PERMISSION_KEYS: PermissionKey[] = [
  'inbox.read',
  'inbox.reply',
  'users.read',
  'users.edit',
  'ops.macros',
  'ops.tags',
  'ops.roles',
]

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  'inbox.read': '상담 조회',
  'inbox.reply': '상담 답변',
  'users.read': '사용자 조회',
  'users.edit': '사용자 조치',
  'ops.macros': '매크로 관리',
  'ops.tags': '태그 관리',
  'ops.roles': '권한 관리',
}
