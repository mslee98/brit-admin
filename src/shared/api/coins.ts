import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { coinsHttpApi } from '@/shared/api/coins.http'
import { coinsMockApi } from '@/shared/api/coins.mock'
import type {
  CoinHistorySearchParams,
  CoinLotSearchParams,
  CoinPurchaseSearchParams,
  CreditCoinBody,
} from '@/shared/types/coin'

const impl = () => (mockApiEnabled() ? coinsMockApi : coinsHttpApi)

export const coinsApi = {
  getWallet: (userId: string) => impl().getWallet(userId),
  getHistory: (userId: string, params?: CoinHistorySearchParams) =>
    impl().getHistory(userId, params),
  getLots: (userId: string, params?: CoinLotSearchParams) =>
    impl().getLots(userId, params),
  credit: (userId: string, body: CreditCoinBody, idempotencyKey: string) =>
    impl().credit(userId, body, idempotencyKey),
  listPurchases: (params?: CoinPurchaseSearchParams) =>
    impl().listPurchases(params),
  createPurchase: (userId: string, amount: string) =>
    impl().createPurchase(userId, amount),
  completePurchase: (purchaseId: string) => impl().completePurchase(purchaseId),
}
