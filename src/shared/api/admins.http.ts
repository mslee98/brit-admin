import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminDetail,
  AdminListItem,
  AdminSearchParams,
  RegisterAdminBody,
  RevokeAdminRoleBody,
  RevokeAdminSessionsResult,
  UpdateAdminPermissionsBody,
  UpdateAdminProfileBody,
} from '@/shared/types/admin'

function buildQuery(params: AdminSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.keyword?.trim()) sp.set('keyword', params.keyword.trim())
  if (params.role && params.role !== 'ALL') sp.set('role', params.role)
  if (params.adminLevel !== undefined && params.adminLevel !== 'ALL') {
    sp.set('adminLevel', String(params.adminLevel))
  }
  if (params.isLeader !== undefined && params.isLeader !== 'ALL') {
    sp.set('isLeader', String(params.isLeader))
  }
  if (params.isActive !== undefined && params.isActive !== 'ALL') {
    sp.set('isActive', String(params.isActive))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const adminsHttpApi = {
  search(params: AdminSearchParams = {}) {
    return httpRequest<PageResult<AdminListItem>>(
      `/admin/admins${buildQuery(params)}`,
    )
  },

  getDetail(adminId: string) {
    return httpRequest<AdminDetail>(`/admin/admins/${adminId}`)
  },

  register(body: RegisterAdminBody) {
    return httpRequest<{ id: string }>('/admin/admins', {
      method: 'POST',
      body,
    })
  },

  updateProfile(adminId: string, body: UpdateAdminProfileBody) {
    return httpRequest<void>(`/admin/admins/${adminId}/profile`, {
      method: 'PATCH',
      body,
      empty: true,
    })
  },

  updatePermissions(adminId: string, body: UpdateAdminPermissionsBody) {
    return httpRequest<void>(`/admin/admins/${adminId}/permissions`, {
      method: 'PUT',
      body,
      empty: true,
    })
  },

  activate(adminId: string, reason: string) {
    return httpRequest<void>(`/admin/admins/${adminId}/activate`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },

  deactivate(adminId: string, reason: string) {
    return httpRequest<void>(`/admin/admins/${adminId}/deactivate`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },

  revokeRole(adminId: string, body: RevokeAdminRoleBody) {
    return httpRequest<void>(`/admin/admins/${adminId}/revoke-role`, {
      method: 'POST',
      body,
      empty: true,
    })
  },

  revokeSessions(adminId: string, reason: string) {
    return httpRequest<RevokeAdminSessionsResult>(
      `/admin/admins/${adminId}/revoke-sessions`,
      {
        method: 'POST',
        body: { reason },
      },
    )
  },
}
