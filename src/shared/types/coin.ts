export type CoinWallet = {
  totalBalance: string
  availableBalance: string
  lockedBalance: string
  sellableBalance: string
  nonSellableBalance: string
  lockedSellableBalance: string
  lockedNonSellableBalance: string
  pendingSellableBalance: string
}

export type CoinHistoryItem = {
  id: string
  type: string
  amount: string
  balanceType: 'SELLABLE' | 'NON_SELLABLE'
  direction: 'IN' | 'OUT'
  createdAt: string
  reference?: { type: string; id: string | null }
}

export type CoinLotItem = {
  id: string
  sourceType: string
  originalAmount: string
  remainingAmount: string
  lockedAmount: string
  consumedAmount: string
  sellable: boolean
  status: string
  availableAt: string
  createdAt: string
}

export type CreditCoinBody = {
  amount: string
  sellable: boolean
  reason: string
}

export type CoinHistorySearchParams = {
  page?: number
  size?: number
  type?: string
}

export type CoinLotSearchParams = {
  page?: number
  size?: number
}
