import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminTradeCoinLot,
  AdminTradeDetail,
  AdminTradeEvent,
  AdminTradeListItem,
  OpenDisputeBody,
  ResolveDisputeBody,
  TradeSearchParams,
  TradeTimeoutSearchParams,
} from '@/shared/types/p2p'

function buildQuery(
  params: Record<string, string | number | boolean | undefined>,
): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    sp.set(key, String(value))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const tradesHttpApi = {
  search(params: TradeSearchParams = {}) {
    return httpRequest<PageResult<AdminTradeListItem>>(
      `/admin/trades${buildQuery({
        keyword: params.keyword?.trim(),
        status: params.status,
        buyerUserId: params.buyerUserId,
        sellerUserId: params.sellerUserId,
        createdFrom: params.createdFrom,
        createdTo: params.createdTo,
        isTimedOut: params.isTimedOut,
        partyUserId: params.partyUserId,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  listTimeouts(params: TradeTimeoutSearchParams = {}) {
    return httpRequest<PageResult<AdminTradeListItem>>(
      `/admin/trades/timeouts${buildQuery({
        keyword: params.keyword?.trim(),
        createdFrom: params.createdFrom,
        createdTo: params.createdTo,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  getDetail(tradeId: string) {
    return httpRequest<AdminTradeDetail>(`/admin/trades/${tradeId}`)
  },

  listEvents(tradeId: string) {
    return httpRequest<AdminTradeEvent[]>(`/admin/trades/${tradeId}/events`)
  },

  listCoinLots(tradeId: string) {
    return httpRequest<AdminTradeCoinLot[]>(`/admin/trades/${tradeId}/coin-lots`)
  },

  confirmLatePayment(tradeId: string, reason: string) {
    return httpRequest<AdminTradeDetail>(
      `/admin/trades/${tradeId}/confirm-late-payment`,
      { method: 'POST', body: { reason } },
    )
  },

  confirmNonPayment(tradeId: string, reason: string) {
    return httpRequest<AdminTradeDetail>(
      `/admin/trades/${tradeId}/confirm-non-payment`,
      { method: 'POST', body: { reason } },
    )
  },

  openDispute(tradeId: string, body: OpenDisputeBody) {
    return httpRequest<AdminTradeDetail>(
      `/admin/trades/${tradeId}/open-dispute`,
      { method: 'POST', body },
    )
  },

  resolveDispute(tradeId: string, body: ResolveDisputeBody) {
    return httpRequest<AdminTradeDetail>(
      `/admin/trades/${tradeId}/resolve-dispute`,
      { method: 'POST', body },
    )
  },
}
