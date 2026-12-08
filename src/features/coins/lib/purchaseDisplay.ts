import type { CoinPurchaseStatus } from '@/shared/types/coin'

export const COIN_PURCHASE_STATUS_LABEL: Record<CoinPurchaseStatus, string> = {
  PENDING: '대기',
  COMPLETED: '완료',
  CANCELLED: '취소',
}

export const COIN_PURCHASE_STATUS_TONE: Record<
  CoinPurchaseStatus,
  'warning' | 'success' | 'neutral'
> = {
  PENDING: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
}
