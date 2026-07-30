export type Macro = {
  id: string
  title: string
  body: string
  updatedAt: string
}

export type Tag = {
  id: string
  name: string
  /** CSS variable key or token color name */
  color: 'brand' | 'success' | 'warning' | 'danger' | 'secondary'
}

export type PermissionKey =
  | 'inbox.read'
  | 'inbox.reply'
  | 'customers.read'
  | 'customers.edit'
  | 'ops.macros'
  | 'ops.tags'
  | 'ops.roles'

export type RolePermission = {
  role: import('./user').UserRole
  permissions: Record<PermissionKey, boolean>
}

export const PERMISSION_KEYS: PermissionKey[] = [
  'inbox.read',
  'inbox.reply',
  'customers.read',
  'customers.edit',
  'ops.macros',
  'ops.tags',
  'ops.roles',
]

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  'inbox.read': '상담 조회',
  'inbox.reply': '상담 답변',
  'customers.read': '고객 조회',
  'customers.edit': '고객 수정',
  'ops.macros': '매크로 관리',
  'ops.tags': '태그 관리',
  'ops.roles': '권한 관리',
}
