import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminUserDetail,
  AdminUserListItem,
  ApproveRegistrationBody,
  RejectRegistrationBody,
  StatusChangeResult,
  UserApprovalDetail,
  UserApprovalListItem,
  UserOpsSnapshot,
  UserStatus,
} from '@/shared/types/user'

export type UserSearchParams = {
  q?: string
  status?: UserStatus | 'ALL'
  page?: number
  size?: number
}

function buildQuery(params: UserSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.q?.trim()) sp.set('q', params.q.trim())
  if (params.status && params.status !== 'ALL') sp.set('status', params.status)
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const usersHttpApi = {
  search(params: UserSearchParams = {}) {
    return httpRequest<PageResult<AdminUserListItem>>(
      `/admin/users${buildQuery(params)}`,
    )
  },

  getDetail(userId: string) {
    return httpRequest<AdminUserDetail>(`/admin/users/${userId}`)
  },

  suspend(userId: string, reason: string) {
    return httpRequest<StatusChangeResult>(`/admin/users/${userId}/suspend`, {
      method: 'POST',
      body: { reason },
    })
  },

  unsuspend(userId: string) {
    return httpRequest<void>(`/admin/users/${userId}/unsuspend`, {
      method: 'POST',
      empty: true,
    })
  },

  withdraw(userId: string, reason: string) {
    return httpRequest<StatusChangeResult>(`/admin/users/${userId}/withdraw`, {
      method: 'POST',
      body: { reason },
    })
  },

  getOpsSnapshot(userId: string) {
    return httpRequest<UserOpsSnapshot>(`/admin/users/${userId}/ops-snapshot`)
  },

  terminateAllSessions(userId: string) {
    return httpRequest<void>(`/admin/users/${userId}/sessions/terminate-all`, {
      method: 'POST',
      empty: true,
    })
  },
}

export const approvalsHttpApi = {
  listPending(page = 1, size = 20) {
    return httpRequest<PageResult<UserApprovalListItem>>(
      `/admin/registration-reviews?page=${page}&size=${size}`,
    )
  },

  getDetail(userId: string) {
    return httpRequest<UserApprovalDetail>(
      `/admin/registration-reviews/${userId}`,
    )
  },

  approve(userId: string, body: ApproveRegistrationBody) {
    return httpRequest<StatusChangeResult>(
      `/admin/registration-reviews/${userId}/approve`,
      { method: 'POST', body },
    )
  },

  reject(userId: string, body: RejectRegistrationBody) {
    return httpRequest<StatusChangeResult>(
      `/admin/registration-reviews/${userId}/reject`,
      { method: 'POST', body },
    )
  },
}
