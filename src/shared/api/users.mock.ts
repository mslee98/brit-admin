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
  UserOpsSnapshot,
  UserRecentActivity,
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

  async getOpsSnapshot(userId: string): Promise<UserOpsSnapshot> {
    await delay()
    const user = users.find((u) => u.id === userId)
    if (!user) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    const ongoingTrades = Math.abs(hashFromId(user.id + 'trade')) % 5
    const ongoingDisputes = Math.abs(hashFromId(user.id + 'dispute')) % 3
    const availableCoin = String(
      10000 + (Math.abs(hashFromId(user.id + 'coin')) % 200000),
    )
    const sellableCoin = String(
      Math.abs(hashFromId(user.id + 'sellable')) % 50000,
    )
    const lockedCoin = String(
      Math.abs(hashFromId(user.id + 'locked-coin')) % 50000,
    )
    const totalCoin = (
      BigInt(availableCoin) + BigInt(lockedCoin)
    ).toString()
    const activeSessions = 1 + (Math.abs(hashFromId(user.id + 'session')) % 4)
    const lifetimeTrades =
      5 + (Math.abs(hashFromId(user.id + 'lifetime-trade')) % 80)
    const completedTrades = Math.max(
      0,
      lifetimeTrades - ongoingTrades - (Math.abs(hashFromId(user.id + 'fail')) % 4),
    )
    const ongoingTradeAmount =
      ongoingTrades > 0
        ? String(50_000 + (Math.abs(hashFromId(user.id + 'trade-amt')) % 500_000))
        : null
    const lifetimeDisputes =
      ongoingDisputes + (Math.abs(hashFromId(user.id + 'lifetime-dispute')) % 4)
    const bank = bankAccounts[user.id]
    const bankName = bank
      ? getBankDisplayName(bank.bankCode)
      : mockBankNames['088'] ?? '신한'
    const accountNumberMasked =
      bank?.accountNumberMasked ??
      `****${String(Math.abs(hashFromId(user.id + 'acct')) % 10000).padStart(4, '0')}`

    const now = Date.now()
    const recentActivities = buildRecentActivities(user, { now })

    return {
      userId,
      bankStatus: getBankStatus(user.status),
      walletStatus:
        user.status === 'SUSPENDED'
          ? 'LOCKED'
          : user.status === 'PENDING' || user.status === 'REJECTED'
            ? 'RESTRICTED'
            : 'NORMAL',
      totalCoin,
      availableCoin,
      sellableCoin,
      lockedCoin,
      ongoingTrades,
      ongoingTradeAmount,
      lifetimeTrades,
      completedTrades,
      cancelledTrades: Math.abs(hashFromId(user.id + 'cancel')) % 4,
      forceCompletedDisputes: Math.abs(hashFromId(user.id + 'force')) % 3,
      ongoingDisputes,
      lifetimeDisputes,
      activeSessions,
      needsPinUnlock: user.status === 'SUSPENDED' || ongoingDisputes > 1,
      bankName,
      accountNumberMasked,
      recentActivities,
      provisional: true,
    }
  },

  async terminateAllSessions(userId: string): Promise<{ provisional: true }> {
    await delay()
    const user = users.find((u) => u.id === userId)
    if (!user) {
      throw new ApiError({
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: '사용자를 찾을 수 없어요.',
      })
    }
    return { provisional: true }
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
  const name = mockBankNames[bankCode]
  if (name) return name
  return bankCode ? `은행(${bankCode})` : '—'
}

function getBankStatus(status: AdminUserDetail['status']): UserOpsSnapshot['bankStatus'] {
  if (status === 'PENDING') return 'PENDING_APPROVAL'
  if (status === 'REJECTED') return 'REJECTED'
  if (status === 'SUSPENDED') return 'SUSPENDED'
  if (status === 'WITHDRAWN') return 'CLOSED'
  return 'ACTIVE'
}

function buildRecentActivities(
  user: AdminUserDetail,
  opts: { now: number },
): UserRecentActivity[] {
  const hours = (h: number) => new Date(opts.now - h * 3_600_000).toISOString()
  const activities: UserRecentActivity[] = []
  if (user.lastLoginAt) {
    activities.push({
      at: user.lastLoginAt,
      type: 'login',
      label: '로그인',
    })
  } else {
    activities.push({
      at: hours(2),
      type: 'login',
      label: '로그인',
    })
  }
  const purchase = 10_000 + (Math.abs(hashFromId(user.id + 'buy')) % 90_000)
  activities.push({
    at: hours(8),
    type: 'coin_purchase',
    label: `Coin ${purchase.toLocaleString('ko-KR')} 구매`,
    amount: purchase,
  })
  const charge = 10_000 + (Math.abs(hashFromId(user.id + 'charge')) % 50_000)
  activities.push({
    at: hours(10),
    type: 'partner_charge',
    label: `A업체 CHARGE ${charge.toLocaleString('ko-KR')}`,
    amount: charge,
  })
  const orderAmt = 50_000 + (Math.abs(hashFromId(user.id + 'order')) % 150_000)
  activities.push({
    at: hours(12),
    type: 'order',
    label: `판매 주문 등록 ${orderAmt.toLocaleString('ko-KR')}`,
    amount: orderAmt,
  })
  return activities.sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
  )
}

function hashFromId(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return hash
}
