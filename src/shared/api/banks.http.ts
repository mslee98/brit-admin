import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  Bank,
  BankSearchParams,
  CreateBankBody,
  UpdateBankBody,
} from '@/shared/types/bank'

function buildQuery(params: BankSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.keyword?.trim()) sp.set('keyword', params.keyword.trim())
  if (params.isActive !== undefined && params.isActive !== 'ALL') {
    sp.set('isActive', String(params.isActive))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const banksHttpApi = {
  search(params: BankSearchParams = {}) {
    return httpRequest<PageResult<Bank>>(`/admin/banks${buildQuery(params)}`)
  },

  getDetail(bankId: number) {
    return httpRequest<Bank>(`/admin/banks/${bankId}`)
  },

  create(body: CreateBankBody) {
    return httpRequest<Bank>('/admin/banks', {
      method: 'POST',
      body,
    })
  },

  update(bankId: number, body: UpdateBankBody) {
    return httpRequest<Bank>(`/admin/banks/${bankId}`, {
      method: 'PATCH',
      body,
    })
  },

  activate(bankId: number, reason: string) {
    return httpRequest<void>(`/admin/banks/${bankId}/activate`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },

  deactivate(bankId: number, reason: string) {
    return httpRequest<void>(`/admin/banks/${bankId}/deactivate`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },
}
