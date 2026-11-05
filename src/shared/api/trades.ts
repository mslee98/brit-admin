import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { tradesHttpApi } from '@/shared/api/trades.http'
import { tradesMockApi } from '@/shared/api/trades.mock'
import type {
  OpenDisputeBody,
  ResolveDisputeBody,
  TradeSearchParams,
  TradeTimeoutSearchParams,
} from '@/shared/types/p2p'

const impl = () => (mockApiEnabled() ? tradesMockApi : tradesHttpApi)

export const tradesApi = {
  search: (params?: TradeSearchParams) => impl().search(params),
  listTimeouts: (params?: TradeTimeoutSearchParams) =>
    impl().listTimeouts(params),
  getDetail: (tradeId: string) => impl().getDetail(tradeId),
  listEvents: (tradeId: string) => impl().listEvents(tradeId),
  listCoinLots: (tradeId: string) => impl().listCoinLots(tradeId),
  confirmLatePayment: (tradeId: string, reason: string) =>
    impl().confirmLatePayment(tradeId, reason),
  confirmNonPayment: (tradeId: string, reason: string) =>
    impl().confirmNonPayment(tradeId, reason),
  openDispute: (tradeId: string, body: OpenDisputeBody) =>
    impl().openDispute(tradeId, body),
  resolveDispute: (tradeId: string, body: ResolveDisputeBody) =>
    impl().resolveDispute(tradeId, body),
}
