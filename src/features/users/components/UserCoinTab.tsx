import { CoinLedgerDetailDrawer } from '@/features/users/components/coin/CoinLedgerDetailDrawer'
import { CoinLotDetailDrawer } from '@/features/users/components/coin/CoinLotDetailDrawer'
import {
  UserCoinLedgerPanel,
} from '@/features/users/components/coin/UserCoinLedgerPanel'
import {
  UserCoinLotsPanel,
  type LotFilter,
} from '@/features/users/components/coin/UserCoinLotsPanel'
import { UserWalletPanel } from '@/features/users/components/coin/UserWalletPanel'
import { CreateCoinPurchaseDrawer } from '@/features/users/drawers/CreateCoinPurchaseDrawer'
import { CreditCoinDrawer } from '@/features/users/drawers/CreditCoinDrawer'
import { DataNotice } from '@/design-system'
import { ApiError } from '@/shared/api/types'
import { coinsApi } from '@/shared/api/coins'
import type {
  CoinHistoryItem,
  CoinLotItem,
  CoinWallet,
} from '@/shared/types/coin'
import type { UserStatus, WalletStatus } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

const EMPTY_WALLET: CoinWallet = {
  totalBalance: '0',
  availableBalance: '0',
  lockedBalance: '0',
  sellableBalance: '0',
  nonSellableBalance: '0',
  lockedSellableBalance: '0',
  lockedNonSellableBalance: '0',
  pendingSellableBalance: '0',
}

const PAGE_SIZE = 20

export function UserCoinTab({
  userId,
  userName,
  userStatus,
  walletStatus,
  creditOpen,
  onCreditOpenChange,
  purchaseOpen,
  onPurchaseOpenChange,
  onCredited,
}: {
  userId: string
  userName: string
  userStatus: UserStatus
  walletStatus: WalletStatus
  creditOpen: boolean
  onCreditOpenChange: (open: boolean) => void
  purchaseOpen: boolean
  onPurchaseOpenChange: (open: boolean) => void
  onCredited: () => Promise<void>
}) {
  const [historyPage, setHistoryPage] = useState(1)
  const [lotsPage, setLotsPage] = useState(1)
  const [lotFilter, setLotFilter] = useState<LotFilter>('ALL')
  const [ledgerKeyword, setLedgerKeyword] = useState('')
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('ALL')
  const [ledgerBalanceFilter, setLedgerBalanceFilter] = useState('ALL')
  const [selectedLot, setSelectedLot] = useState<CoinLotItem | null>(null)
  const [selectedEntry, setSelectedEntry] = useState<CoinHistoryItem | null>(
    null,
  )
  const canAdjust = userStatus === 'ACTIVE'

  const walletQuery = useQuery({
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
  })

  const historyQuery = useQuery({
    queryKey: ['user', userId, 'coins', 'history', historyPage],
    queryFn: () =>
      coinsApi.getHistory(userId, { page: historyPage, size: PAGE_SIZE }),
  })

  const lotsQuery = useQuery({
    queryKey: ['user', userId, 'coins', 'lots', lotsPage],
    queryFn: () => coinsApi.getLots(userId, { page: lotsPage, size: PAGE_SIZE }),
  })

  const lastChangedAt = historyQuery.data?.items[0]?.createdAt

  return (
    <div className="space-y-4">
      <DataNotice>
        이 화면에서는 Coin 지급(credit)만 가능해요. 차감(debit) API는 서버에
        있지만 Admin UI에는 아직 연결하지 않았어요.
      </DataNotice>
      <UserWalletPanel
        wallet={walletQuery.data}
        walletStatus={walletStatus}
        lastChangedAt={lastChangedAt}
        loading={walletQuery.isLoading}
        error={walletQuery.isError ? walletQuery.error : undefined}
        canAdjust={canAdjust}
        onAdjust={() => onCreditOpenChange(true)}
        onPurchase={() => onPurchaseOpenChange(true)}
      />

      <UserCoinLotsPanel
        lots={lotsQuery.data?.items ?? []}
        totalItems={lotsQuery.data?.pagination.totalItems ?? 0}
        page={lotsPage}
        pageSize={PAGE_SIZE}
        filter={lotFilter}
        loading={lotsQuery.isLoading}
        error={lotsQuery.isError ? lotsQuery.error : undefined}
        onFilterChange={(next) => {
          setLotFilter(next)
        }}
        onPageChange={setLotsPage}
        onSelectLot={setSelectedLot}
      />

      <UserCoinLedgerPanel
        entries={historyQuery.data?.items ?? []}
        totalItems={historyQuery.data?.pagination.totalItems ?? 0}
        page={historyPage}
        pageSize={PAGE_SIZE}
        keyword={ledgerKeyword}
        typeFilter={ledgerTypeFilter}
        balanceFilter={ledgerBalanceFilter}
        loading={historyQuery.isLoading}
        error={historyQuery.isError ? historyQuery.error : undefined}
        onKeywordChange={setLedgerKeyword}
        onTypeFilterChange={setLedgerTypeFilter}
        onBalanceFilterChange={setLedgerBalanceFilter}
        onPageChange={setHistoryPage}
        onSelectEntry={setSelectedEntry}
      />

      <CreateCoinPurchaseDrawer
        open={purchaseOpen}
        userId={userId}
        userName={userName}
        onClose={() => onPurchaseOpenChange(false)}
      />

      <CreditCoinDrawer
        open={creditOpen}
        userId={userId}
        userName={userName}
        wallet={walletQuery.data}
        onClose={() => onCreditOpenChange(false)}
        onCredited={async () => {
          setHistoryPage(1)
          setLotsPage(1)
          await onCredited()
        }}
      />

      <CoinLotDetailDrawer
        lot={selectedLot}
        onClose={() => setSelectedLot(null)}
      />
      <CoinLedgerDetailDrawer
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
      />
    </div>
  )
}
