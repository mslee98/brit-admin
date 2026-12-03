import {
  BalanceSummaryCard,
  Button,
  DataNotice,
  DefinitionList,
  EmptyState,
  WalletStatusBadge,
  WidgetCard,
} from '@/design-system'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinWallet } from '@/shared/types/coin'
import type { WalletStatus } from '@/shared/types/user'

type Props = {
  wallet?: CoinWallet
  walletStatus: WalletStatus
  lastChangedAt?: string
  loading?: boolean
  error?: unknown
  canAdjust: boolean
  onAdjust: () => void
  onPurchase: () => void
}

export function UserWalletPanel({
  wallet,
  walletStatus,
  lastChangedAt,
  loading,
  error,
  canAdjust,
  onAdjust,
  onPurchase,
}: Props) {
  return (
    <WidgetCard
      title="지갑"
      description="현재 사용자의 Coin 잔액과 사용 상태예요."
      action={
        <div className="flex items-center gap-2">
          <WalletStatusBadge status={walletStatus} />
          <Button
            size="sm"
            variant="secondary"
            disabled={!canAdjust}
            onClick={onPurchase}
          >
            충전 요청
          </Button>
          <Button size="sm" disabled={!canAdjust} onClick={onAdjust}>
            Coin 보정
          </Button>
        </div>
      }
    >
      {!canAdjust ? (
        <DataNotice className="mb-4">
          이용 중인 회원에게만 충전 요청과 Coin 보정을 할 수 있어요.
        </DataNotice>
      ) : null}
      {loading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : error ? (
        <EmptyState
          title="지갑을 불러오지 못했어요"
          description={formatApiError(error)}
        />
      ) : wallet ? (
        <BalanceSummaryCard
          totalLabel="총 보유 Coin"
          totalValue={formatCoinAmount(wallet.totalBalance)}
          unit="Coin"
          items={[
            {
              label: '판매 가능',
              value: formatCoinAmount(wallet.sellableBalance),
              hint:
                wallet.lockedSellableBalance !== '0'
                  ? `잠금 ${formatCoinAmount(wallet.lockedSellableBalance)}`
                  : undefined,
            },
            {
              label: '판매 불가',
              value: formatCoinAmount(wallet.nonSellableBalance),
              hint:
                wallet.lockedNonSellableBalance !== '0'
                  ? `잠금 ${formatCoinAmount(wallet.lockedNonSellableBalance)}`
                  : undefined,
            },
            {
              label: '잠금',
              value: formatCoinAmount(wallet.lockedBalance),
              hint:
                wallet.pendingSellableBalance !== '0'
                  ? `대기 ${formatCoinAmount(wallet.pendingSellableBalance)}`
                  : undefined,
            },
          ]}
          meta={
            <DefinitionList
              dense
              items={[
                {
                  label: '지갑 상태',
                  value: <WalletStatusBadge status={walletStatus} />,
                },
                {
                  label: '사용 가능',
                  value: formatCoinAmount(wallet.availableBalance),
                },
                {
                  label: '최근 변경',
                  value: lastChangedAt
                    ? formatDateTime(lastChangedAt)
                    : '—',
                },
              ]}
            />
          }
        />
      ) : null}
    </WidgetCard>
  )
}
