import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminUserDetail,
  AdminUserListItem,
  AdminUserPartnerLink,
  ApproveRegistrationBody,
  BankAccountChangeResult,
  BankAccountReviewListItem,
  RejectRegistrationBody,
  StatusChangeResult,
  UserApprovalDetail,
  UserApprovalListItem,
  UserBankAccountStatus,
  UserOpsSnapshot,
  UserStatus,
  WalletStatus,
} from '@/shared/types/user'

export type UserSearchParams = {
  q?: string
  status?: UserStatus | 'ALL'
  page?: number
  size?: number
  bankStatus?: UserBankAccountStatus | 'ALL'
  walletStatus?: WalletStatus | 'ALL'
  /** true=처리 필요, false=처리 필요 없음, omit=전체 */
  needsAction?: boolean
}

function buildQuery(params: UserSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.q?.trim()) sp.set('q', params.q.trim())
  if (params.status && params.status !== 'ALL') sp.set('status', params.status)
  if (params.bankStatus && params.bankStatus !== 'ALL') {
    sp.set('bankStatus', params.bankStatus)
  }
  if (params.walletStatus && params.walletStatus !== 'ALL') {
    sp.set('walletStatus', params.walletStatus)
  }
  if (params.needsAction === true) sp.set('needsAction', 'true')
  if (params.needsAction === false) sp.set('needsAction', 'false')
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
    return httpRequest<{ revokedSessionCount: number }>(
      `/admin/users/${userId}/sessions/terminate-all`,
      { method: 'POST' },
    )
  },

  listBankAccountReviews(page = 1, size = 20) {
    return httpRequest<PageResult<BankAccountReviewListItem>>(
      `/admin/users/bank-account-reviews?page=${page}&size=${size}&status=PENDING_APPROVAL`,
    )
  },

  approveBankAccountChange(userId: string, bankAccountId: string) {
    return httpRequest<BankAccountChangeResult>(
      `/admin/users/${userId}/bank-accounts/${bankAccountId}/approve`,
      { method: 'POST' },
    )
  },

  rejectBankAccountChange(
    userId: string,
    bankAccountId: string,
    reason: string,
  ) {
    return httpRequest<BankAccountChangeResult>(
      `/admin/users/${userId}/bank-accounts/${bankAccountId}/reject`,
      { method: 'POST', body: { reason } },
    )
  },

  listPartnerLinks(userId: string) {
    return httpRequest<AdminUserPartnerLink[]>(
      `/admin/users/${userId}/partner-links`,
    )
  },
}

export const approvalsHttpApi = {
  listPending(page = 1, size = 20) {
    return httpRequest<PageResult<UserApprovalListItem>>(
      `/admin/registration-reviews?page=${page}&size=${size}&status=PENDING`,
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
