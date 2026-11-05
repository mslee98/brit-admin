import { MetricWidget } from '@/design-system'
import {
  formatFeeRateBps,
  partnerLabels,
} from '@/features/partners/lib/partnersCopy'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { PartnerDashboard } from '@/shared/types/partner'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CircleDollarSign,
  Coins,
  Percent,
  Wallet,
} from 'lucide-react'

type Props = {
  dashboard?: PartnerDashboard
  loading?: boolean
  onGoFees: () => void
}

export function PartnerKpiRow({ dashboard, loading, onGoFees }: Props) {
  const dash = (value: string) => (loading ? '…' : value)

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <MetricWidget
        label={partnerLabels.metricFeeRate}
        value={dash(formatFeeRateBps(dashboard?.activeFeeRateBps))}
        hint={
          dashboard?.activeFeePolicyId ? '활성 정책' : '수수료 탭에서 등록'
        }
        icon={<Percent size={18} strokeWidth={1.75} />}
        onClick={onGoFees}
      />
      <MetricWidget
        label={partnerLabels.metricTodayFee}
        value={dash(formatCoinAmount(dashboard?.todayFeeAmount ?? '0'))}
        hint="오늘 발생"
        icon={<CircleDollarSign size={18} strokeWidth={1.75} />}
        onClick={onGoFees}
      />
      <MetricWidget
        label={partnerLabels.metricCumulativeFee}
        value={dash(formatCoinAmount(dashboard?.cumulativeFeeAmount ?? '0'))}
        hint="누적(발생+정산)"
        icon={<Coins size={18} strokeWidth={1.75} />}
        onClick={onGoFees}
      />
      <MetricWidget
        label={partnerLabels.metricAccruedFee}
        value={dash(formatCoinAmount(dashboard?.accruedFeeAmount ?? '0'))}
        hint="미정산"
        icon={<Wallet size={18} strokeWidth={1.75} />}
        onClick={onGoFees}
      />
      <MetricWidget
        label={partnerLabels.metricTodayCharge}
        value={dash(
          `${dashboard?.todayChargeCount ?? 0}건 · ${formatCoinAmount(dashboard?.todayChargeAmount ?? '0')}`,
        )}
        hint="오늘 완료"
        icon={<ArrowDownToLine size={18} strokeWidth={1.75} />}
      />
      <MetricWidget
        label={partnerLabels.metricTodayRedeem}
        value={dash(
          `${dashboard?.todayRedeemCount ?? 0}건 · ${formatCoinAmount(dashboard?.todayRedeemAmount ?? '0')}`,
        )}
        hint="오늘 완료"
        icon={<ArrowUpFromLine size={18} strokeWidth={1.75} />}
      />
    </div>
  )
}
