import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { banksHttpApi } from '@/shared/api/banks.http'
import { banksMockApi } from '@/shared/api/banks.mock'
import type {
  BankSearchParams,
  CreateBankBody,
  UpdateBankBody,
} from '@/shared/types/bank'

export type { BankSearchParams }

const impl = () => (mockApiEnabled() ? banksMockApi : banksHttpApi)

export const banksApi = {
  search: (params?: BankSearchParams) => impl().search(params),
  getDetail: (bankId: number) => impl().getDetail(bankId),
  create: (body: CreateBankBody) => impl().create(body),
  update: (bankId: number, body: UpdateBankBody) => impl().update(bankId, body),
  activate: (bankId: number, reason: string) => impl().activate(bankId, reason),
  deactivate: (bankId: number, reason: string) =>
    impl().deactivate(bankId, reason),
}
