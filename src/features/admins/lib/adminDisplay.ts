import type { AdminDetail, AdminListItem, AdminRole } from '@/shared/types/admin'
import { dutyLabel, roleLabel } from '@/features/admins/lib/adminCopy'

export function adminDutyLabel(isActive: boolean): string {
  return dutyLabel(isActive)
}

export function adminDutyTone(
  isActive: boolean,
): 'success' | 'warning' | 'neutral' {
  return isActive ? 'success' : 'warning'
}

export function adminRoleLabel(role: AdminRole | string): string {
  return roleLabel(role)
}

export function permissionChips(item: {
  canViewRevenue: boolean
  canViewFullIdentity: boolean
}): string[] {
  const chips: string[] = []
  if (item.canViewRevenue) chips.push('수익')
  if (item.canViewFullIdentity) chips.push('신원')
  return chips
}

export function primaryAdminRole(roles: AdminRole[]): AdminRole | null {
  if (roles.includes('SYS_ADMIN')) return 'SYS_ADMIN'
  if (roles.includes('ADMIN')) return 'ADMIN'
  return null
}

export function adminDisplayName(
  admin:
    | Pick<AdminListItem, 'name' | 'loginId'>
    | Pick<AdminDetail, 'name' | 'loginId'>,
): string {
  return admin.name?.trim() || admin.loginId
}

export function auditActionLabel(actionType: string): string {
  const map: Record<string, string> = {
    GRANT_ADMIN_ROLE: '관리자로 올리기',
    CHANGE_ADMIN_PROFILE: '등급·리더 바꾸기',
    CHANGE_ADMIN_PERMISSION: '수익·신원 조회 권한',
    ACTIVATE_ADMIN: '관리 업무 다시 켜기',
    DEACTIVATE_ADMIN: '관리 업무 일시 중지',
    REVOKE_ADMIN_ROLE: '관리자 권한 빼기',
    REVOKE_ADMIN_SESSIONS: '로그인 강제 종료',
  }
  return map[actionType] ?? actionType
}

export function processingHint(input: {
  isActive: boolean
  activeSessionCount: number
}): string {
  if (!input.isActive) {
    return '관리 업무가 꺼져 있어요. 필요하면 다시 켜 주세요.'
  }
  if (input.activeSessionCount >= 5) {
    return '로그인 기기가 많아요. 이상하면 강제 종료를 검토해 주세요.'
  }
  return '특별히 확인할 일은 없어요.'
}
