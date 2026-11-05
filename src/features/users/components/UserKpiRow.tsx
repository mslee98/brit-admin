import { MetricWidget } from '@/design-system'
import {
  formatCompletionRate,
  formatOpsCount,
} from '@/features/users/lib/opsFormat'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { UserOpsSnapshot } from '@/shared/types/user'
import {
  ArrowLeftRight,
  ChartColumn,
  Coins,
  ShieldAlert,
} from 'lucide-react'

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
  onNavigateTab: (tab: TabId) => void
}

/**
 * 상단 운영 KPI — 거래 판단에 바로 쓰는 4개.
 * 계좌 상태는 개요 「계정·거래 자격」/「등록 계좌」위젯으로 이동.
 */
export function UserKpiRow({ opsSnapshot, onNavigateTab }: Props) {
  const totalCoin = opsSnapshot?.totalCoin
  const available = opsSnapshot?.availableCoin
  const locked = opsSnapshot?.lockedCoin
  const coinHintParts: string[] = []
  if (available != null) {
    coinHintParts.push(`사용 가능 ${formatCoinAmount(available)}`)
  }
  if (locked != null) {
    coinHintParts.push(`보류 ${formatCoinAmount(locked)}`)
  }
  const coinHint =
    coinHintParts.length > 0 ? coinHintParts.join(' · ') : undefined

  const ongoing = opsSnapshot?.ongoingTrades
  const ongoingAmount = opsSnapshot?.ongoingTradeAmount
  const tradeHint =
    ongoingAmount != null
      ? `${formatCoinAmount(ongoingAmount)}원`
      : ongoing === 0
        ? '대기 중 없음'
        : undefined

  const lifetime = opsSnapshot?.lifetimeTrades
  const completed = opsSnapshot?.completedTrades
  const lifetimeHint = formatCompletionRate(completed, lifetime)

  const disputes = opsSnapshot?.lifetimeDisputes ?? opsSnapshot?.ongoingDisputes
  const ongoingDisputes = opsSnapshot?.ongoingDisputes
  const disputeHint =
    ongoingDisputes != null
      ? `진행 중 ${ongoingDisputes.toLocaleString('ko-KR')}건`
      : undefined

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <MetricWidget
        label="총 보유 Coin"
        value={totalCoin != null ? formatCoinAmount(totalCoin) : '—'}
        hint={coinHint}
        icon={<Coins size={18} strokeWidth={1.75} />}
        onClick={() => onNavigateTab('coin')}
      />
      <MetricWidget
        label="진행 중 거래"
        value={formatOpsCount(ongoing, '건')}
        hint={tradeHint}
        icon={<ArrowLeftRight size={18} strokeWidth={1.75} />}
        onClick={() => onNavigateTab('orders')}
      />
      <MetricWidget
        label="누적 거래"
        value={formatOpsCount(lifetime, '건')}
        hint={lifetimeHint === '—' ? undefined : lifetimeHint}
        icon={<ChartColumn size={18} strokeWidth={1.75} />}
        onClick={() => onNavigateTab('orders')}
      />
      <MetricWidget
        label="분쟁"
        value={formatOpsCount(disputes, '건')}
        hint={disputeHint}
        icon={<ShieldAlert size={18} strokeWidth={1.75} />}
        onClick={() => onNavigateTab('disputes')}
      />
    </div>
  )
}
