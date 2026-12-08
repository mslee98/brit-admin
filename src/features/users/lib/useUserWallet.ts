import { coinsApi } from '@/shared/api/coins'
import { ApiError } from '@/shared/api/types'
import type { CoinWallet } from '@/shared/types/coin'
import { useQuery } from '@tanstack/react-query'

/** 지갑이 아직 없는 사용자 — 0으로 본다 (서버 `COIN_WALLET_NOT_FOUND`) */
export const EMPTY_WALLET: CoinWallet = {
  totalBalance: '0',
  availableBalance: '0',
  lockedBalance: '0',
  sellableBalance: '0',
  nonSellableBalance: '0',
  lockedSellableBalance: '0',
  lockedNonSellableBalance: '0',
  pendingSellableBalance: '0',
}

/** 사용자 지갑 — Coin 탭과 사이드 패널이 같은 캐시를 쓴다 */
export function useUserWallet(userId: string, enabled = true) {
  return useQuery({
    queryKey: ['user', userId, 'coins', 'wallet'],
    queryFn: async () => {
      try {
        return await coinsApi.getWallet(userId)
      } catch (error) {
        if (error instanceof ApiError && error.code === 'COIN_WALLET_NOT_FOUND') {
          return EMPTY_WALLET
        }
        throw error
      }
    },
    enabled: enabled && Boolean(userId),
  })
}
