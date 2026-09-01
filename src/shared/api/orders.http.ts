import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminBuyOrderDetail,
  AdminBuyOrderListItem,
  AdminSellOrderCoinLot,
  AdminSellOrderDetail,
  AdminSellOrderListItem,
  BuyOrderSearchParams,
  SellOrderSearchParams,
} from '@/shared/types/p2p'

function buildQuery(
  params: Record<string, string | number | undefined>,
): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    sp.set(key, String(value))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const ordersHttpApi = {
  searchBuyOrders(params: BuyOrderSearchParams = {}) {
    return httpRequest<PageResult<AdminBuyOrderListItem>>(
      `/admin/buy-orders${buildQuery({
        keyword: params.keyword?.trim(),
        buyerUserId: params.buyerUserId,
        status: params.status,
        createdFrom: params.createdFrom,
        createdTo: params.createdTo,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  getBuyOrder(orderId: string) {
    return httpRequest<AdminBuyOrderDetail>(`/admin/buy-orders/${orderId}`)
  },

  searchSellOrders(params: SellOrderSearchParams = {}) {
    return httpRequest<PageResult<AdminSellOrderListItem>>(
      `/admin/sell-orders${buildQuery({
        keyword: params.keyword?.trim(),
        sellerUserId: params.sellerUserId,
        status: params.status,
        createdFrom: params.createdFrom,
        createdTo: params.createdTo,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  getSellOrder(orderId: string) {
    return httpRequest<AdminSellOrderDetail>(`/admin/sell-orders/${orderId}`)
  },

  getSellOrderCoinLots(orderId: string) {
    return httpRequest<AdminSellOrderCoinLot[]>(
      `/admin/sell-orders/${orderId}/coin-lots`,
    )
  },
}
