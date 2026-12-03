import { useMockApi as mockApiEnabled } from '@/shared/api/types'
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
  terminateAllSessions: (
    userId: string,
  ): Promise<{ revokedSessionCount: number } | { provisional: true }> =>
    usersImpl().terminateAllSessions(userId),
  listBankAccountReviews: (page?: number, size?: number) =>
    usersImpl().listBankAccountReviews(page, size),
  approveBankAccountChange: (userId: string, bankAccountId: string) =>
    usersImpl().approveBankAccountChange(userId, bankAccountId),
  rejectBankAccountChange: (
    userId: string,
    bankAccountId: string,
    reason: string,
  ) => usersImpl().rejectBankAccountChange(userId, bankAccountId, reason),
  listPartnerLinks: (userId: string) => usersImpl().listPartnerLinks(userId),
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

