import { useMockApi } from '@/shared/api/types'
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

const usersImpl = () => (useMockApi() ? usersMockApi : usersHttpApi)
const approvalsImpl = () => (useMockApi() ? approvalsMockApi : approvalsHttpApi)

export const usersApi = {
  search: (params?: UserSearchParams) => usersImpl().search(params),
  getDetail: (userId: string) => usersImpl().getDetail(userId),
  suspend: (userId: string, reason: string) =>
    usersImpl().suspend(userId, reason),
  unsuspend: (userId: string) => usersImpl().unsuspend(userId),
  withdraw: (userId: string, reason: string) =>
    usersImpl().withdraw(userId, reason),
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
