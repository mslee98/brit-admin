import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  CoinHistoryItem,
  CoinHistorySearchParams,
  CoinLotItem,
  CoinLotSearchParams,
  CoinPurchase,
  CoinPurchaseSearchParams,
  CoinWallet,
  CreditCoinBody,
} from '@/shared/types/coin'

function buildQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    sp.set(key, String(value))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const coinsHttpApi = {
  getWallet(userId: string) {
    return httpRequest<CoinWallet>(`/admin/users/${userId}/coins/wallet`)
  },

  getHistory(userId: string, params: CoinHistorySearchParams = {}) {
    return httpRequest<PageResult<CoinHistoryItem>>(
      `/admin/users/${userId}/coins/history${buildQuery({
        page: params.page,
        size: params.size,
        type: params.type,
      })}`,
    )
  },

  getLots(userId: string, params: CoinLotSearchParams = {}) {
    return httpRequest<PageResult<CoinLotItem>>(
      `/admin/users/${userId}/coins/lots${buildQuery({
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  listPurchases(params: CoinPurchaseSearchParams = {}) {
    return httpRequest<PageResult<CoinPurchase>>(
      `/admin/coin-purchases${buildQuery({
        status: params.status,
        userId: params.userId,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  createPurchase(userId: string, amount: string) {
    return httpRequest<CoinPurchase>(`/admin/users/${userId}/coin-purchases`, {
      method: 'POST',
      body: { amount },
    })
  },

  completePurchase(purchaseId: string) {
    return httpRequest<CoinWallet>(
      `/admin/coin-purchases/${purchaseId}/complete`,
      { method: 'POST' },
    )
  },

  credit(userId: string, body: CreditCoinBody, idempotencyKey: string) {
    return httpRequest<CoinWallet>(`/admin/users/${userId}/coins/credit`, {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
    })
  },
}
