import { SummaryMetricCard } from '@/design-system'
import {
  formatCompletionRate,
  formatOpsCount,
} from '@/features/users/lib/opsFormat'
import { bankStatusDisplayLabel } from '@/features/users/lib/userDisplay'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { UserBankAccountStatus, UserOpsSnapshot } from '@/shared/types/user'

type TabId =
  | 'summary'
  | 'coin'
  | 'orders'
  | 'accountReview'
  | 'disputes'
  | 'security'
  | 'partners'
  | 'audit'

type Props = {
  opsSnapshot?: UserOpsSnapshot
  bankStatus: UserBankAccountStatus
  onNavigateTab: (tab: TabId) => void
}

export function UserKpiRow({
  opsSnapshot,
  bankStatus,
  onNavigateTab,
}: Props) {
  const totalCoin = opsSnapshot?.totalCoin
  const sellable = opsSnapshot?.sellableCoin
  const locked = opsSnapshot?.lockedCoin
  const coinHint =
    sellable != null && locked != null
      ? `판매가능 ${formatCoinAmount(sellable)} · 잠금 ${formatCoinAmount(locked)}`
      : undefined

  const ongoing = opsSnapshot?.ongoingTrades
  const ongoingAmount = opsSnapshot?.ongoingTradeAmount
  const tradeHint =
    ongoingAmount != null
      ? `${formatCoinAmount(ongoingAmount)}원`
      : ongoing === 0
        ? '진행 없음'
        : undefined

  const lifetime = opsSnapshot?.lifetimeTrades
  const completed = opsSnapshot?.completedTrades
  const lifetimeHint = formatCompletionRate(completed, lifetime)

  const disputes = opsSnapshot?.lifetimeDisputes ?? opsSnapshot?.ongoingDisputes
  const ongoingDisputes = opsSnapshot?.ongoingDisputes
  const disputeHint =
    ongoingDisputes != null
      ? `진행 ${ongoingDisputes.toLocaleString('ko-KR')}건`
      : undefined

  const bankLabel = bankStatusDisplayLabel(bankStatus)
  const bankHint = [opsSnapshot?.bankName, opsSnapshot?.accountNumberMasked]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <SummaryMetricCard
        label="보유 Coin"
        value={totalCoin != null ? formatCoinAmount(totalCoin) : '—'}
        hint={coinHint}
        onClick={() => onNavigateTab('coin')}
      />
      <SummaryMetricCard
        label="진행 거래"
        value={formatOpsCount(ongoing, '건')}
        hint={tradeHint}
        onClick={() => onNavigateTab('orders')}
      />
      <SummaryMetricCard
        label="누적 거래"
        value={formatOpsCount(lifetime, '건')}
        hint={lifetimeHint === '—' ? undefined : lifetimeHint}
        onClick={() => onNavigateTab('orders')}
      />
      <SummaryMetricCard
        label="분쟁"
        value={formatOpsCount(disputes, '건')}
        hint={disputeHint}
        onClick={() => onNavigateTab('disputes')}
      />
      <SummaryMetricCard
        label="계좌"
        value={bankLabel}
        hint={bankHint || undefined}
        onClick={() => onNavigateTab('accountReview')}
      />
    </div>
  )
}
