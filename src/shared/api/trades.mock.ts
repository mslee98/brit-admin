import { ApiError } from '@/shared/api/types'
import { inCreatedRange } from '@/shared/lib/dateRange'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminTradeDetail,
  AdminTradeEvent,
  AdminTradeListItem,
  OpenDisputeBody,
  ResolveDisputeBody,
  TradeSearchParams,
  TradeStatus,
  TradeTimeoutSearchParams,
} from '@/shared/types/p2p'

const buyer = {
  userId: 'buyer-1',
  loginId: 'buyer01',
  name: '홍길동',
}
const seller = {
  userId: 'seller-1',
  loginId: 'seller01',
  name: '김판매',
}

const now = Date.now()

function iso(offsetMs: number): string {
  return new Date(now + offsetMs).toISOString()
}

function listItem(
  id: string,
  n: string,
  status: TradeStatus,
  extra: Partial<AdminTradeListItem> = {},
): AdminTradeListItem {
  return {
    id,
    tradeNumber: `TRD-20260818-${n}`,
    buyer,
    seller,
    coinAmount: '100000',
    paymentAmount: '100000',
    status,
    buyerPaymentDueAt: iso(5 * 60 * 1000),
    sellerConfirmationDueAt:
      status === 'WAITING_SELLER_CONFIRMATION' ||
      status === 'COIN_TRANSFERRING' ||
      status === 'COMPLETED'
        ? iso(8 * 60 * 1000)
        : null,
    buyerReportedPaidAt:
      status === 'WAITING_BUYER_PAYMENT' || status === 'PAYMENT_TIMEOUT'
        ? null
        : iso(-2 * 60 * 1000),
    createdAt: iso(-10 * 60 * 1000),
    ...extra,
  }
}

let trades: AdminTradeListItem[] = [
  listItem('trade-wait-pay', '001', 'WAITING_BUYER_PAYMENT'),
  listItem('trade-timeout', '002', 'PAYMENT_TIMEOUT', {
    buyerPaymentDueAt: iso(-60 * 1000),
  }),
  listItem('trade-wait-seller', '003', 'WAITING_SELLER_CONFIRMATION', {
    sellerConfirmationDueAt: iso(3 * 60 * 1000),
    buyerReportedPaidAt: iso(-90 * 1000),
  }),
  listItem('trade-disputed', '004', 'DISPUTED', {
    sellerConfirmationDueAt: iso(-30 * 1000),
    buyerReportedPaidAt: iso(-4 * 60 * 1000),
  }),
  listItem('trade-disputed-2', '007', 'DISPUTED', {
    sellerConfirmationDueAt: iso(-5 * 60 * 1000),
    buyerReportedPaidAt: iso(-50 * 60 * 1000),
    paymentAmount: '200000',
    coinAmount: '200000',
    createdAt: iso(-40 * 60 * 1000),
  }),
  listItem('trade-done', '005', 'COMPLETED', {
    sellerConfirmationDueAt: iso(-2 * 60 * 1000),
  }),
  listItem('trade-cancel', '006', 'CANCELLED', {
    buyerPaymentDueAt: iso(-5 * 60 * 1000),
  }),
]

const details = new Map<string, AdminTradeDetail>()

function seedDetail(item: AdminTradeListItem): AdminTradeDetail {
  const events: AdminTradeEvent[] = [
    {
      eventCode: 'TRADE_CREATED',
      previousStatus: null,
      newStatus: 'WAITING_BUYER_PAYMENT',
      actorType: 'SYSTEM',
      actorUserId: null,
      message: null,
      metadata: null,
      createdAt: item.createdAt,
    },
  ]
  if (item.buyerReportedPaidAt) {
    events.push({
      eventCode: 'BUYER_REPORTED_PAYMENT',
      previousStatus: 'WAITING_BUYER_PAYMENT',
      newStatus: 'WAITING_SELLER_CONFIRMATION',
      actorType: 'BUYER',
      actorUserId: item.buyer.userId,
      message: null,
      metadata: null,
      createdAt: item.buyerReportedPaidAt,
    })
  }
  if (item.status === 'PAYMENT_TIMEOUT') {
    events.push({
      eventCode: 'BUYER_PAYMENT_TIMED_OUT',
      previousStatus: 'WAITING_BUYER_PAYMENT',
      newStatus: 'PAYMENT_TIMEOUT',
      actorType: 'SYSTEM',
      actorUserId: null,
      message: null,
      metadata: null,
      createdAt: item.buyerPaymentDueAt,
    })
  }
  return {
    ...item,
    sellerBankAccount: {
      bankCode: '088',
      bankName: '신한은행',
      accountNumber: '110482901234',
      accountNumberMasked: '1104-**-******4',
      holderName: seller.name,
    },
    buyOrder: { id: `buy-${item.id}`, orderNumber: `BUY-20260818-${item.tradeNumber.slice(-3)}` },
    sellOrder: {
      id: `sell-${item.id}`,
      orderNumber: `SELL-20260818-${item.tradeNumber.slice(-3)}`,
    },
    coinLots: [
      {
        coinLotId: 'lot-1',
        allocatedAmount: item.coinAmount,
        transferredAmount: item.status === 'COMPLETED' ? item.coinAmount : '0',
        returnedAmount: item.status === 'CANCELLED' ? item.coinAmount : '0',
      },
    ],
    events,
    dispute:
      item.status === 'DISPUTED'
        ? {
            id: `disp-${item.id}`,
            disputeNumber: 'TD-20260818-001',
            status: 'OPEN_UNASSIGNED',
            priority: 'NORMAL',
            reasonCode: 'SELLER_CONFIRMATION_TIMEOUT',
            requestedAt: item.createdAt,
            assignedAdminUserId: null,
            assignedAdminName: null,
            assignedAt: null,
          }
        : null,
    buyerPaymentTimeoutSeconds: 300,
    sellerConfirmationTimeoutSeconds: 180,
    sellerConfirmedAt: item.status === 'COMPLETED' ? iso(-60 * 1000) : null,
    completedAt: item.status === 'COMPLETED' ? iso(-30 * 1000) : null,
    cancelledAt: item.status === 'CANCELLED' ? iso(-30 * 1000) : null,
  }
}

for (const item of trades) {
  details.set(item.id, seedDetail(item))
}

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

function matchesKeyword(row: AdminTradeListItem, keyword?: string): boolean {
  if (!keyword?.trim()) return true
  const q = keyword.trim().toLowerCase()
  return [
    row.tradeNumber,
    row.buyer.loginId,
    row.buyer.name,
    row.seller.loginId,
    row.seller.name,
  ]
    .join(' ')
    .toLowerCase()
    .includes(q)
}

function isTimedOut(row: AdminTradeListItem): boolean {
  const t = Date.now()
  if (row.status === 'PAYMENT_TIMEOUT') return true
  if (
    row.status === 'WAITING_BUYER_PAYMENT' &&
    new Date(row.buyerPaymentDueAt).getTime() <= t
  ) {
    return true
  }
  if (
    row.status === 'WAITING_SELLER_CONFIRMATION' &&
    row.sellerConfirmationDueAt &&
    new Date(row.sellerConfirmationDueAt).getTime() <= t
  ) {
    return true
  }
  return false
}

function requireTrade(tradeId: string): AdminTradeDetail {
  const found = details.get(tradeId)
  if (!found) {
    throw new ApiError({
      statusCode: 404,
      code: 'TRADE_NOT_FOUND',
      message: '거래를 찾을 수 없어요.',
    })
  }
  return found
}

function syncList(detail: AdminTradeDetail): void {
  details.set(detail.id, detail)
  trades = trades.map((row) =>
    row.id === detail.id
      ? {
          id: detail.id,
          tradeNumber: detail.tradeNumber,
          buyer: detail.buyer,
          seller: detail.seller,
          coinAmount: detail.coinAmount,
          paymentAmount: detail.paymentAmount,
          status: detail.status,
          buyerPaymentDueAt: detail.buyerPaymentDueAt,
          sellerConfirmationDueAt: detail.sellerConfirmationDueAt,
          buyerReportedPaidAt: detail.buyerReportedPaidAt,
          createdAt: detail.createdAt,
        }
      : row,
  )
}

export const tradesMockApi = {
  search(params: TradeSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    let rows = trades.filter(
      (row) =>
        matchesKeyword(row, params.keyword) && inCreatedRange(row.createdAt, params),
    )
    if (params.status) rows = rows.filter((row) => row.status === params.status)
    if (params.buyerUserId) {
      rows = rows.filter((row) => row.buyer.userId === params.buyerUserId)
    }
    if (params.sellerUserId) {
      rows = rows.filter((row) => row.seller.userId === params.sellerUserId)
    }
    if (params.partyUserId) {
      rows = rows.filter(
        (row) =>
          row.buyer.userId === params.partyUserId ||
          row.seller.userId === params.partyUserId,
      )
    }
    if (params.isTimedOut) rows = rows.filter(isTimedOut)
    return delay(pageResult(rows, page, size))
  },

  listTimeouts(params: TradeTimeoutSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    const rows = trades.filter(
      (row) =>
        matchesKeyword(row, params.keyword) &&
        isTimedOut(row) &&
        inCreatedRange(row.createdAt, params),
    )
    return delay(pageResult(rows, page, size))
  },

  getDetail(tradeId: string) {
    return delay(requireTrade(tradeId))
  },

  listEvents(tradeId: string) {
    return delay(requireTrade(tradeId).events)
  },

  listCoinLots(tradeId: string) {
    return delay(requireTrade(tradeId).coinLots)
  },

  confirmLatePayment(tradeId: string, reason: string) {
    const trade = requireTrade(tradeId)
    if (trade.status !== 'PAYMENT_TIMEOUT') {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_INVALID_STATUS',
        message: '현재 거래 상태에서는 할 수 없는 행동이에요.',
      })
    }
    const next: AdminTradeDetail = {
      ...trade,
      status: 'WAITING_SELLER_CONFIRMATION',
      sellerConfirmationDueAt: iso(180 * 1000),
      events: [
        ...trade.events,
        {
          eventCode: 'ADMIN_CONFIRMED_LATE_PAYMENT',
          previousStatus: 'PAYMENT_TIMEOUT',
          newStatus: 'WAITING_SELLER_CONFIRMATION',
          actorType: 'ADMIN',
          actorUserId: 'admin-1',
          message: null,
          metadata: { reason },
          createdAt: iso(0),
        },
      ],
    }
    syncList(next)
    return delay(next)
  },

  confirmNonPayment(tradeId: string, reason: string) {
    const trade = requireTrade(tradeId)
    if (trade.status !== 'PAYMENT_TIMEOUT') {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_INVALID_STATUS',
        message: '현재 거래 상태에서는 할 수 없는 행동이에요.',
      })
    }
    const next: AdminTradeDetail = {
      ...trade,
      status: 'CANCELLED',
      cancelledAt: iso(0),
      events: [
        ...trade.events,
        {
          eventCode: 'ADMIN_CONFIRMED_NON_PAYMENT',
          previousStatus: 'PAYMENT_TIMEOUT',
          newStatus: 'CANCELLED',
          actorType: 'ADMIN',
          actorUserId: 'admin-1',
          message: null,
          metadata: { reason },
          createdAt: iso(0),
        },
      ],
    }
    syncList(next)
    return delay(next)
  },

  openDispute(tradeId: string, body: OpenDisputeBody) {
    const trade = requireTrade(tradeId)
    if (
      trade.status === 'COMPLETED' ||
      trade.status === 'CANCELLED' ||
      trade.status === 'DISPUTED'
    ) {
      throw new ApiError({
        statusCode: 409,
        code:
          trade.status === 'DISPUTED'
            ? 'TRADE_DISPUTE_ALREADY_EXISTS'
            : 'TRADE_INVALID_STATUS',
        message:
          trade.status === 'DISPUTED'
            ? '이미 분쟁이 열린 거래예요.'
            : '현재 거래 상태에서는 할 수 없는 행동이에요.',
      })
    }
    const next: AdminTradeDetail = {
      ...trade,
      status: 'DISPUTED',
      dispute: {
        id: `disp-${trade.id}`,
        disputeNumber: 'TD-20260818-099',
        status: 'OPEN_UNASSIGNED',
        priority: 'NORMAL',
        reasonCode: body.reasonCode,
        requestedAt: iso(0),
        assignedAdminUserId: null,
        assignedAdminName: null,
        assignedAt: null,
      },
      events: [
        ...trade.events,
        {
          eventCode: 'ADMIN_OPENED_DISPUTE',
          previousStatus: trade.status,
          newStatus: 'DISPUTED',
          actorType: 'ADMIN',
          actorUserId: 'admin-1',
          message: null,
          metadata: { reasonCode: body.reasonCode, reason: body.reason },
          createdAt: iso(0),
        },
      ],
    }
    syncList(next)
    return delay(next)
  },

  resolveDispute(tradeId: string, body: ResolveDisputeBody) {
    const trade = requireTrade(tradeId)
    if (trade.status !== 'DISPUTED') {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_INVALID_STATUS',
        message: '현재 거래 상태에서는 할 수 없는 행동이에요.',
      })
    }

    const nextStatus =
      body.resolution === 'FORCE_COMPLETE'
        ? 'COMPLETED'
        : body.resolution === 'FORCE_CANCEL'
          ? 'CANCELLED'
          : 'WAITING_BUYER_PAYMENT'

    const eventCode =
      body.resolution === 'FORCE_COMPLETE'
        ? 'ADMIN_FORCE_COMPLETED'
        : body.resolution === 'FORCE_CANCEL'
          ? 'ADMIN_FORCE_CANCELLED'
          : 'ADMIN_RESUMED_TRADE'

    const next: AdminTradeDetail = {
      ...trade,
      status: nextStatus,
      completedAt: nextStatus === 'COMPLETED' ? iso(0) : trade.completedAt,
      cancelledAt: nextStatus === 'CANCELLED' ? iso(0) : trade.cancelledAt,
      buyerReportedPaidAt:
        body.resolution === 'RESUME' ? null : trade.buyerReportedPaidAt,
      sellerConfirmationDueAt:
        body.resolution === 'RESUME' ? null : trade.sellerConfirmationDueAt,
      dispute: trade.dispute
        ? {
            ...trade.dispute,
            status: 'RESOLVED',
          }
        : null,
      events: [
        ...trade.events,
        {
          eventCode,
          previousStatus: trade.status,
          newStatus: nextStatus,
          actorType: 'ADMIN',
          actorUserId: 'admin-1',
          message: null,
          metadata: {
            resolution: body.resolution,
            reason: body.reason,
          },
          createdAt: iso(0),
        },
      ],
    }
    syncList(next)
    return delay(next)
  },
}
