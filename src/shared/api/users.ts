import { ApiError, useMockApi as mockApiEnabled } from '@/shared/api/types'
import {
  approvalsHttpApi,
  usersHttpApi,
  type UserSearchParams,
} from '@/shared/api/users.http'
import {
  approvalsMockApi,
  getBankDisplayName as mockBankName,
  usersMockApi,
} from '@/shared/api/users.mock'

export type { UserSearchParams }

const usersImpl = () => (mockApiEnabled() ? usersMockApi : usersHttpApi)
const approvalsImpl = () => (mockApiEnabled() ? approvalsMockApi : approvalsHttpApi)

export const usersApi = {
  search: (params?: UserSearchParams) => usersImpl().search(params),
  getDetail: (userId: string) => usersImpl().getDetail(userId),
  suspend: (userId: string, reason: string) =>
    usersImpl().suspend(userId, reason),
  unsuspend: (userId: string) => usersImpl().unsuspend(userId),
  withdraw: (userId: string, reason: string) =>
    usersImpl().withdraw(userId, reason),
  async getOpsSnapshot(userId: string) {
    if (mockApiEnabled()) {
      const snapshot = await usersMockApi.getOpsSnapshot(userId)
      return { ...snapshot, provisional: true }
    }
    const snapshot = await usersHttpApi.getOpsSnapshot(userId)
    return { ...snapshot, provisional: false }
  },
  async terminateAllSessions(userId: string) {
    if (mockApiEnabled()) return usersMockApi.terminateAllSessions(userId)
    try {
      return await usersHttpApi.terminateAllSessions(userId)
    } catch (error) {
      if (!canFallback(error)) throw error
      // Endpoint missing: surface as soft success so UI can toast a limited notice.
      await usersMockApi.terminateAllSessions(userId)
      return { provisional: true as const }
    }
  },
}

export const approvalsApi = {
  listPending: (page?: number, size?: number) =>
    approvalsImpl().listPending(page, size),
  getDetail: (userId: string) => approvalsImpl().getDetail(userId),
  approve: (
    userId: string,
    body: Parameters<typeof approvalsHttpApi.approve>[1],
  ) => approvalsImpl().approve(userId, body),
  reject: (
    userId: string,
    body: Parameters<typeof approvalsHttpApi.reject>[1],
  ) => approvalsImpl().reject(userId, body),
}

export function getBankDisplayName(bankCode: string): string {
  return mockBankName(bankCode)
}

function canFallback(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.statusCode === 404 || error.statusCode === 501
  }
  if (!(error instanceof Error)) return false
  const message = error.message.toLowerCase()
  return message.includes('not found')
}
