import { ApiError } from '@/shared/api/types'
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

type Store = {
  wallet: CoinWallet
  history: CoinHistoryItem[]
  lots: CoinLotItem[]
}

const wallets = new Map<string, Store>()

function emptyWallet(): CoinWallet {
  return {
    totalBalance: '0',
    availableBalance: '0',
    lockedBalance: '0',
    sellableBalance: '0',
    nonSellableBalance: '0',
    lockedSellableBalance: '0',
    lockedNonSellableBalance: '0',
    pendingSellableBalance: '0',
  }
}

function getStore(userId: string): Store {
  const existing = wallets.get(userId)
  if (existing) return existing
  const created: Store = {
    wallet: emptyWallet(),
    history: [],
    lots: [],
  }
  wallets.set(userId, created)
  return created
}

function add(a: string, b: string): string {
  return (BigInt(a) + BigInt(b)).toString()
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

const usedKeys = new Map<string, CreditCoinBody>()
const purchases: CoinPurchase[] = []

export const coinsMockApi = {
  getWallet(userId: string) {
    return delay(getStore(userId).wallet)
  },

  getHistory(userId: string, params: CoinHistorySearchParams = {}) {
    const store = getStore(userId)
    return delay(pageResult(store.history, params.page ?? 1, params.size ?? 20))
  },

  getLots(userId: string, params: CoinLotSearchParams = {}) {
    const store = getStore(userId)
    return delay(pageResult(store.lots, params.page ?? 1, params.size ?? 20))
  },

  credit(userId: string, body: CreditCoinBody, idempotencyKey: string) {
    const previous = usedKeys.get(idempotencyKey)
    if (previous) {
      if (
        previous.amount !== body.amount ||
        previous.sellable !== body.sellable
      ) {
        throw new ApiError({
          statusCode: 409,
          code: 'IDEMPOTENCY_KEY_CONFLICT',
          message: '동일한 키로 다른 내용의 요청이 이미 있어요.',
        })
      }
      return delay(getStore(userId).wallet)
    }
    usedKeys.set(idempotencyKey, body)

    if (!/^[1-9]\d*$/.test(body.amount)) {
      throw new ApiError({
        statusCode: 400,
        code: 'INVALID_COIN_AMOUNT',
        message: 'Coin 금액이 올바르지 않아요.',
      })
    }

    const store = getStore(userId)
    if (body.sellable) {
      store.wallet.sellableBalance = add(store.wallet.sellableBalance, body.amount)
    } else {
      store.wallet.nonSellableBalance = add(
        store.wallet.nonSellableBalance,
        body.amount,
      )
    }
    store.wallet.availableBalance = add(
      store.wallet.sellableBalance,
      store.wallet.nonSellableBalance,
    )
    store.wallet.totalBalance = add(
      store.wallet.availableBalance,
      store.wallet.lockedBalance,
    )

    const now = new Date().toISOString()
    store.history.unshift({
      id: `hist-${store.history.length + 1}`,
      type: 'ADMIN_CREDIT',
      amount: body.amount,
      balanceType: body.sellable ? 'SELLABLE' : 'NON_SELLABLE',
      direction: 'IN',
      createdAt: now,
      reference: { type: 'ADMIN_ADJUSTMENT', id: idempotencyKey },
    })
    store.lots.unshift({
      id: `lot-${store.lots.length + 1}`,
      sourceType: 'ADMIN_ADJUSTMENT',
      originalAmount: body.amount,
      remainingAmount: body.amount,
      lockedAmount: '0',
      consumedAmount: '0',
      sellable: body.sellable,
      status: 'AVAILABLE',
      availableAt: now,
      createdAt: now,
    })

    return delay({ ...store.wallet })
  },

  listPurchases(params: CoinPurchaseSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    const filtered = purchases.filter((purchase) => {
      if (params.status && purchase.status !== params.status) return false
      if (params.userId && purchase.userId !== params.userId) return false
      return true
    })
    return delay(pageResult(filtered, page, size))
  },

  createPurchase(userId: string, amount: string) {
    const purchase: CoinPurchase = {
      id: `purchase-${purchases.length + 1}`,
      userId,
      loginId: userId,
      name: null,
      amount,
      status: 'PENDING',
      completedAt: null,
      createdAt: new Date().toISOString(),
    }
    purchases.unshift(purchase)
    return delay(purchase)
  },

  completePurchase(purchaseId: string) {
    const purchase = purchases.find((item) => item.id === purchaseId)
    if (!purchase || purchase.status !== 'PENDING') {
      return Promise.reject(
        new ApiError({
          statusCode: 409,
          code: 'COIN_TRANSACTION_ALREADY_PROCESSED',
          message: '이미 처리된 충전 요청이에요.',
        }),
      )
    }
    purchase.status = 'COMPLETED'
    purchase.completedAt = new Date().toISOString()
    const store = getStore(purchase.userId)
    store.wallet.nonSellableBalance = add(
      store.wallet.nonSellableBalance,
      purchase.amount,
    )
    store.wallet.totalBalance = add(store.wallet.totalBalance, purchase.amount)
    store.wallet.availableBalance = add(
      store.wallet.availableBalance,
      purchase.amount,
    )
    return delay({ ...store.wallet })
  },
}
