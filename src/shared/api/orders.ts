import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { ordersHttpApi } from '@/shared/api/orders.http'
import { ordersMockApi } from '@/shared/api/orders.mock'
import type {
  BuyOrderSearchParams,
  SellOrderSearchParams,
} from '@/shared/types/p2p'

const impl = () => (mockApiEnabled() ? ordersMockApi : ordersHttpApi)

export const ordersApi = {
  searchBuyOrders: (params?: BuyOrderSearchParams) =>
    impl().searchBuyOrders(params),
  getBuyOrder: (orderId: string) => impl().getBuyOrder(orderId),
  searchSellOrders: (params?: SellOrderSearchParams) =>
    impl().searchSellOrders(params),
  getSellOrder: (orderId: string) => impl().getSellOrder(orderId),
  getSellOrderCoinLots: (orderId: string) => impl().getSellOrderCoinLots(orderId),
}
