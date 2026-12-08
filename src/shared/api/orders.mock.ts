import { ApiError } from '@/shared/api/types'
import { inCreatedRange } from '@/shared/lib/dateRange'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminBuyOrderDetail,
  AdminBuyOrderListItem,
  AdminMatchingAttempt,
  AdminSellOrderCoinLot,
  AdminSellOrderDetail,
  AdminSellOrderListItem,
  BuyOrderSearchParams,
  SellOrderSearchParams,
} from '@/shared/types/p2p'

const buyer = { userId: 'buyer-1', loginId: 'buyer01', name: '홍길동' }
const seller = { userId: 'seller-1', loginId: 'seller01', name: '김판매' }

const buyOrders: AdminBuyOrderListItem[] = [
  {
    id: 'buy-1',
    orderNumber: 'BUY-20260818-001',
    buyer,
    coinAmount: '100000',
    status: 'MATCHED',
    rematchCount: 1,
    matchedAt: '2026-08-18T10:20:00+09:00',
    createdAt: '2026-08-18T10:19:50+09:00',
  },
  {
    id: 'buy-2',
    orderNumber: 'BUY-20260818-002',
    buyer,
    coinAmount: '50000',
    status: 'MATCHING',
    rematchCount: 0,
    matchedAt: null,
    createdAt: '2026-08-18T11:00:00+09:00',
  },
  {
    id: 'buy-3',
    orderNumber: 'BUY-20260818-003',
    buyer,
    coinAmount: '200000',
    status: 'CANCELLED',
    rematchCount: 3,
    matchedAt: null,
    createdAt: '2026-08-18T09:00:00+09:00',
  },
]

const sellOrders: AdminSellOrderListItem[] = [
  {
    id: 'sell-1',
    orderNumber: 'SELL-20260818-001',
    seller,
    originalCoinAmount: '500000',
    remainingCoinAmount: '300000',
    reservedCoinAmount: '100000',
    completedCoinAmount: '100000',
    minimumTradeAmount: '100000',
    status: 'PARTIALLY_MATCHED',
    createdAt: '2026-08-18T10:00:00+09:00',
  },
  {
    id: 'sell-2',
    orderNumber: 'SELL-20260818-002',
    seller,
    originalCoinAmount: '200000',
    remainingCoinAmount: '200000',
    reservedCoinAmount: '0',
    completedCoinAmount: '0',
    minimumTradeAmount: '40000',
    status: 'OPEN',
    createdAt: '2026-08-18T12:00:00+09:00',
  },
]

const attempts: AdminMatchingAttempt[] = [
  {
    id: 'att-1',
    buyOrderId: 'buy-1',
    sellOrderId: 'sell-1',
    result: 'MATCHED',
    tradeId: 'trade-wait-pay',
    reasonCode: null,
    attemptedAt: '2026-08-18T10:20:00+09:00',
  },
  {
    id: 'att-2',
    buyOrderId: 'buy-2',
    sellOrderId: null,
    result: 'NO_MATCH',
    tradeId: null,
    reasonCode: 'NO_ELIGIBLE_SELL_ORDER',
    attemptedAt: '2026-08-18T11:00:02+09:00',
  },
]

function delay<T>(value: T, ms = 120): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function pageResult<T>(items: T[], page: number, size: number): PageResult<T> {
  const start = (page - 1) * size
  return {
    items: items.slice(start, start + size),
    pagination: {
      page,
      size,
      totalItems: items.length,
      totalPages: Math.max(1, Math.ceil(items.length / size)),
    },
  }
}

function includesKeyword(haystack: string, keyword?: string): boolean {
  if (!keyword?.trim()) return true
  return haystack.toLowerCase().includes(keyword.trim().toLowerCase())
}

export const ordersMockApi = {
  searchBuyOrders(params: BuyOrderSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    let rows = buyOrders.filter((row) =>
      includesKeyword(
        `${row.orderNumber} ${row.buyer.loginId} ${row.buyer.name}`,
        params.keyword,
      ),
    )
    if (params.status) rows = rows.filter((row) => row.status === params.status)
    rows = rows.filter((row) => inCreatedRange(row.createdAt, params))
    return delay(pageResult(rows, page, size))
  },

  getBuyOrder(orderId: string) {
    const found = buyOrders.find((row) => row.id === orderId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'BUY_ORDER_NOT_FOUND',
        message: '구매 주문을 찾을 수 없어요.',
      })
    }
    const detail: AdminBuyOrderDetail = {
      ...found,
      nextMatchableAt: found.status === 'MATCHING' ? found.createdAt : null,
      completedAt: found.status === 'COMPLETED' ? found.createdAt : null,
      cancelledAt: found.status === 'CANCELLED' ? found.createdAt : null,
      matchingAttempts: attempts.filter((row) => row.buyOrderId === orderId),
    }
    return delay(detail)
  },

  searchSellOrders(params: SellOrderSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    let rows = sellOrders.filter((row) =>
      includesKeyword(
        `${row.orderNumber} ${row.seller.loginId} ${row.seller.name}`,
        params.keyword,
      ),
    )
    if (params.status) rows = rows.filter((row) => row.status === params.status)
    rows = rows.filter((row) => inCreatedRange(row.createdAt, params))
    return delay(pageResult(rows, page, size))
  },

  getSellOrder(orderId: string) {
    const found = sellOrders.find((row) => row.id === orderId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'SELL_ORDER_NOT_FOUND',
        message: '판매 주문을 찾을 수 없어요.',
      })
    }
    const detail: AdminSellOrderDetail = {
      ...found,
      minSplitRatioBpsSnapshot: 2000,
      completedAt: found.status === 'COMPLETED' ? found.createdAt : null,
      cancelledAt: found.status === 'CANCELLED' ? found.createdAt : null,
      matchingAttempts: attempts.filter((row) => row.sellOrderId === orderId),
    }
    return delay(detail)
  },

  getSellOrderCoinLots(orderId: string) {
    const found = sellOrders.find((row) => row.id === orderId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'SELL_ORDER_NOT_FOUND',
        message: '판매 주문을 찾을 수 없어요.',
      })
    }
    const lots: AdminSellOrderCoinLot[] = [
      {
        coinLotId: 'lot-1',
        sourceType: 'ADMIN_ADJUSTMENT',
        lockedAmount: found.originalCoinAmount,
        consumedAmount: found.completedCoinAmount,
        releasedAmount: '0',
      },
    ]
    return delay(lots)
  },
}
