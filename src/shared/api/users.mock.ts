import {
  MOCK_SESSION,
  mockAdminUsers,
  mockBankNames,
  mockUserBankAccounts,
} from '@/mocks/data'
import { ApiError, type PageResult } from '@/shared/api/types'
import type { UserSearchParams } from '@/shared/api/users.http'
import { delay } from '@/shared/lib/utils'
import type {
  AdminUserDetail,
  AdminUserListItem,
  ApproveRegistrationBody,
  RejectRegistrationBody,
  StatusChangeResult,
  UserApprovalDetail,
  UserApprovalListItem,
} from '@/shared/types/user'

let users = structuredClone(mockAdminUsers)
const bankAccounts = structuredClone(mockUserBankAccounts)

function pageResult<T>(items: T[], page: number, size: number): PageResult<T> {
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / size) || 1)
  const start = (page - 1) * size
  return {
    items: items.slice(start, start + size),
    pagination: { page, size, totalItems, totalPages },
  }
}

function toListItem(u: AdminUserDetail): AdminUserListItem {
  return {
    id: u.id,
    loginId: u.loginId,
    phoneE164: u.phoneE164,
    status: u.status,
    registrationSubmittedAt: u.registrationSubmittedAt,
    lastLoginAt: u.lastLoginAt,
    name: u.name,
    nickname: u.nickname,
  }
}

function toApprovalListItem(u: AdminUserDetail): UserApprovalListItem {
  return {
    ...toListItem(u),
    bankAccount: bankAccounts[u.id] ?? null,
  }
}

function toApprovalDetail(u: AdminUserDetail): UserApprovalDetail {
  return {
    ...toApprovalListItem(u),
    residentRegistrationNumberMasked: u.residentRegistrationNumberMasked,
    birthDate: u.birthDate,
    genderCode: u.genderCode,
    mobileCarrier: u.mobileCarrier,
    approvedAt: u.approvedAt,
    approvedByUserId: u.approvedByUserId,
    rejectedAt: u.rejectedAt,
    rejectionReason: u.rejectionReason,
  }
}

export const usersMockApi = {
  async search(
    params: UserSearchParams = {},
  ): Promise<PageResult<AdminUserListItem>> {
    await delay()
    const q = params.q?.trim().toLowerCase() ?? ''
    const status = params.status ?? 'ALL'
    const page = params.page ?? 1
    const size = params.size ?? 20

    const filtered = users.filter((u) => {
      const matchStatus = status === 'ALL' || u.status === status
      const matchQ =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.loginId.toLowerCase().includes(q) ||
        (u.nickname?.toLowerCase().includes(q) ?? false) ||
        u.phoneE164.includes(q)
      return matchStatus && matchQ
    })

    return pageResult(filtered.map(toListItem), page, size)
  },

  async getDetail(userId: string): Promise<AdminUserDetail> {
    await delay()
    const user = users.find((u) => u.id === userId)
    if (!user) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    return user
  },

  async suspend(userId: string, reason: string): Promise<StatusChangeResult> {
    await delay()
    const idx = users.findIndex((u) => u.id === userId)
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    if (userId === MOCK_SESSION.id) {
      throw new ApiError({
        statusCode: 403,
        code: 'CANNOT_MODIFY_SELF',
        message: '본인 계정은 변경할 수 없어요.',
      })
    }
    if (users[idx].status !== 'ACTIVE') {
      throw new ApiError({
        statusCode: 409,
        code: 'INVALID_STATUS_TRANSITION',
        message: '현재 상태에서는 요청한 작업을 할 수 없어요.',
      })
    }
    users[idx] = {
      ...users[idx],
      status: 'SUSPENDED',
      suspendedAt: new Date().toISOString(),
      suspensionReason: reason,
      suspendedByUserId: MOCK_SESSION.id,
    }
    return { id: userId, status: 'SUSPENDED' }
  },

  async unsuspend(userId: string): Promise<void> {
    await delay()
    const idx = users.findIndex((u) => u.id === userId)
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    if (users[idx].status !== 'SUSPENDED') {
      throw new ApiError({
        statusCode: 409,
        code: 'INVALID_STATUS_TRANSITION',
        message: '현재 상태에서는 요청한 작업을 할 수 없어요.',
      })
    }
    users[idx] = {
      ...users[idx],
      status: 'ACTIVE',
      suspendedAt: null,
      suspensionReason: null,
      suspendedByUserId: null,
    }
  },

  async withdraw(userId: string, reason: string): Promise<StatusChangeResult> {
    await delay()
    const idx = users.findIndex((u) => u.id === userId)
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    if (userId === MOCK_SESSION.id) {
      throw new ApiError({
        statusCode: 403,
        code: 'CANNOT_MODIFY_SELF',
        message: '본인 계정은 변경할 수 없어요.',
      })
    }
    const st = users[idx].status
    if (st !== 'ACTIVE' && st !== 'SUSPENDED') {
      throw new ApiError({
        statusCode: 409,
        code: 'INVALID_STATUS_TRANSITION',
        message: '현재 상태에서는 요청한 작업을 할 수 없어요.',
      })
    }
    users[idx] = {
      ...users[idx],
      status: 'WITHDRAWN',
      withdrawnAt: new Date().toISOString(),
      withdrawalReason: reason,
    }
    return { id: userId, status: 'WITHDRAWN' }
  },
}

export const approvalsMockApi = {
  async listPending(
    page = 1,
    size = 20,
  ): Promise<PageResult<UserApprovalListItem>> {
    await delay()
    const pending = users
      .filter((u) => u.status === 'PENDING')
      .sort(
        (a, b) =>
          new Date(b.registrationSubmittedAt).getTime() -
          new Date(a.registrationSubmittedAt).getTime(),
      )
      .map(toApprovalListItem)
    return pageResult(pending, page, size)
  },

  async getDetail(userId: string): Promise<UserApprovalDetail> {
    await delay()
    const user = users.find((u) => u.id === userId)
    if (!user) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    return toApprovalDetail(user)
  },

  async approve(
    userId: string,
    body: ApproveRegistrationBody,
  ): Promise<StatusChangeResult> {
    await delay()
    if (
      !body.identityChecked ||
      !body.phoneChecked ||
      !body.bankAccountChecked ||
      !body.holderNameMatched
    ) {
      throw new ApiError({
        statusCode: 400,
        code: 'USER_APPROVAL_CHECKLIST_INCOMPLETE',
        message: '승인 전 확인 항목을 모두 체크해 주세요.',
      })
    }
    const idx = users.findIndex((u) => u.id === userId)
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    if (users[idx].status !== 'PENDING') {
      throw new ApiError({
        statusCode: 409,
        code: 'USER_APPROVAL_NOT_PENDING',
        message: '이미 승인·반려된 요청이에요.',
      })
    }
    users[idx] = {
      ...users[idx],
      status: 'ACTIVE',
      approvedAt: new Date().toISOString(),
      approvedByUserId: MOCK_SESSION.id,
    }
    const ba = bankAccounts[userId]
    if (ba) bankAccounts[userId] = { ...ba, status: 'ACTIVE' }
    return { id: userId, status: 'ACTIVE' }
  },

  async reject(
    userId: string,
    body: RejectRegistrationBody,
  ): Promise<StatusChangeResult> {
    await delay()
    if (!body.rejectionReason?.trim()) {
      throw new ApiError({
        statusCode: 400,
        code: 'UNKNOWN',
        message: '반려 사유가 필요합니다.',
      })
    }
    const idx = users.findIndex((u) => u.id === userId)
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    if (users[idx].status !== 'PENDING') {
      throw new ApiError({
        statusCode: 409,
        code: 'USER_APPROVAL_NOT_PENDING',
        message: '이미 승인·반려된 요청이에요.',
      })
    }
    users[idx] = {
      ...users[idx],
      status: 'REJECTED',
      rejectedAt: new Date().toISOString(),
      rejectionReason: body.rejectionReason.trim(),
    }
    const ba = bankAccounts[userId]
    if (ba) bankAccounts[userId] = { ...ba, status: 'REJECTED' }
    return { id: userId, status: 'REJECTED' }
  },
}

export function getBankDisplayName(bankCode: string): string {
  return mockBankNames[bankCode] ?? bankCode
}
