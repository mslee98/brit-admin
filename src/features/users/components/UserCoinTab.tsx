import {
  Badge,
  Button,
  DataNotice,
  DataTable,
  EmptyState,
  Pagination,
  Section,
  SummaryMetricCard,
} from '@/design-system'
import { CreditCoinDrawer } from '@/features/users/drawers/CreditCoinDrawer'
import {
  coinLedgerTypeLabel,
  coinLotStatusLabel,
  coinLotStatusTone,
  coinSourceTypeLabel,
} from '@/features/users/lib/coinCopy'
import { ApiError, formatApiError } from '@/shared/api/types'
import { coinsApi } from '@/shared/api/coins'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinWallet } from '@/shared/types/coin'
import type { UserStatus } from '@/shared/types/user'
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
  creditOpen,
  onCreditOpenChange,
  onCredited,
}: {
  userId: string
  userName: string
  userStatus: UserStatus
  creditOpen: boolean
  onCreditOpenChange: (open: boolean) => void
  onCredited: () => Promise<void>
}) {
  const [historyPage, setHistoryPage] = useState(1)
  const [lotsPage, setLotsPage] = useState(1)
  const canCredit = userStatus === 'ACTIVE'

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

  const wallet = walletQuery.data

  return (
    <div className="space-y-8">
      <Section
        title="지갑"
        description="판매 가능 Coin만 판매 주문에 쓸 수 있어요."
        actions={
          <Button
            size="sm"
            disabled={!canCredit}
            onClick={() => onCreditOpenChange(true)}
          >
            Coin 지급
          </Button>
        }
      >
        {!canCredit ? (
          <DataNotice className="mb-4">
            ACTIVE 사용자에게만 Coin을 지급할 수 있어요.
          </DataNotice>
        ) : null}
        {walletQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : walletQuery.isError ? (
          <EmptyState
            title="지갑을 불러오지 못했어요"
            description={formatApiError(walletQuery.error)}
          />
        ) : wallet ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <SummaryMetricCard
              label="판매 불가"
              value={formatCoinAmount(wallet.nonSellableBalance)}
              hint={
                wallet.lockedNonSellableBalance !== '0'
                  ? `잠금 ${formatCoinAmount(wallet.lockedNonSellableBalance)}`
                  : undefined
              }
            />
            <SummaryMetricCard
              label="판매 가능"
              value={formatCoinAmount(wallet.sellableBalance)}
              hint={
                wallet.lockedSellableBalance !== '0'
                  ? `잠금 ${formatCoinAmount(wallet.lockedSellableBalance)}`
                  : undefined
              }
            />
            <SummaryMetricCard
              label="잠금"
              value={formatCoinAmount(wallet.lockedBalance)}
            />
            <SummaryMetricCard
              label="전체"
              value={formatCoinAmount(wallet.totalBalance)}
              hint={`사용 가능 ${formatCoinAmount(wallet.availableBalance)}`}
            />
          </div>
        ) : null}
      </Section>

      <Section title="Coin Lot">
        {lotsQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : lotsQuery.isError ? (
          <EmptyState
            title="Lot을 불러오지 못했어요"
            description={formatApiError(lotsQuery.error)}
          />
        ) : (
          <>
            <DataTable
              rows={lotsQuery.data?.items ?? []}
              rowKey={(r) => r.id}
              columns={[
                {
                  key: 'source',
                  header: '출처',
                  render: (r) => coinSourceTypeLabel(r.sourceType),
                },
                {
                  key: 'sellable',
                  header: '판매',
                  render: (r) => (
                    <Badge tone={r.sellable ? 'brand' : 'neutral'}>
                      {r.sellable ? '가능' : '불가'}
                    </Badge>
                  ),
                },
                {
                  key: 'remaining',
                  header: '잔여',
                  render: (r) => formatCoinAmount(r.remainingAmount),
                },
                {
                  key: 'locked',
                  header: '잠금',
                  render: (r) => formatCoinAmount(r.lockedAmount),
                },
                {
                  key: 'original',
                  header: '최초',
                  render: (r) => formatCoinAmount(r.originalAmount),
                },
                {
                  key: 'status',
                  header: '상태',
                  render: (r) => (
                    <Badge tone={coinLotStatusTone(r.status)}>
                      {coinLotStatusLabel(r.status)}
                    </Badge>
                  ),
                },
                {
                  key: 'created',
                  header: '생성',
                  render: (r) => formatDateTime(r.createdAt),
                },
              ]}
            />
            <Pagination
              page={lotsPage}
              size={PAGE_SIZE}
              total={lotsQuery.data?.pagination.totalItems ?? 0}
              onPageChange={setLotsPage}
            />
          </>
        )}
      </Section>

      <Section title="원장">
        {historyQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : historyQuery.isError ? (
          <EmptyState
            title="원장을 불러오지 못했어요"
            description={formatApiError(historyQuery.error)}
          />
        ) : (
          <>
            <DataTable
              rows={historyQuery.data?.items ?? []}
              rowKey={(r) => r.id}
              columns={[
                {
                  key: 'type',
                  header: '유형',
                  render: (r) => coinLedgerTypeLabel(r.type),
                },
                {
                  key: 'dir',
                  header: '방향',
                  render: (r) => (
                    <Badge tone={r.direction === 'IN' ? 'success' : 'danger'}>
                      {r.direction === 'IN' ? '입금' : '출금'}
                    </Badge>
                  ),
                },
                {
                  key: 'amount',
                  header: '금액',
                  render: (r) => formatCoinAmount(r.amount),
                },
                {
                  key: 'balance',
                  header: '잔액 구분',
                  render: (r) =>
                    r.balanceType === 'SELLABLE' ? '판매 가능' : '판매 불가',
                },
                {
                  key: 'created',
                  header: '시각',
                  render: (r) => formatDateTime(r.createdAt),
                },
              ]}
            />
            <Pagination
              page={historyPage}
              size={PAGE_SIZE}
              total={historyQuery.data?.pagination.totalItems ?? 0}
              onPageChange={setHistoryPage}
            />
          </>
        )}
      </Section>

      <CreditCoinDrawer
        open={creditOpen}
        userId={userId}
        userName={userName}
        wallet={wallet}
        onClose={() => onCreditOpenChange(false)}
        onCredited={async () => {
          setHistoryPage(1)
          setLotsPage(1)
          await onCredited()
        }}
      />
    </div>
  )
}
