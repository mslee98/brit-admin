import { Badge, KpiCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { dashboardLabels, formatPercentBps } from '@/features/dashboard/lib/dashboardCopy'
import { daysSince } from '@/features/dashboard/lib/format'
import {
  comparisonLabel,
  useDashboardPeriodContext,
} from '@/features/dashboard/lib/period'
import {
  usePartnerReceivables,
  usePartnerSummary,
} from '@/features/dashboard/lib/partnerQueries'
import { formatWon } from '@/shared/lib/utils'

/** ① 수익 — 발생 수수료 · 실효 요율 · 전환 원금 · 받을 돈(지금 기준) */
export function PartnerKpiSection() {
  const period = useDashboardPeriodContext()
  const summary = usePartnerSummary(period.params)
  const receivables = usePartnerReceivables()
  const compare = comparisonLabel(period.period)

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <SectionState query={summary} skeletonHeight={132}>
        {(data) => (
          <KpiCard
            label="발생 수수료"
            value={formatWon(data.fees.accrued.value)}
            compare={data.fees.accrued}
            comparisonLabel={compare}
            sub={[
              `충전 ${formatWon(data.fees.byType.CHARGE)} · 환전 ${formatWon(data.fees.byType.REDEEM)}`,
            ]}
          />
        )}
      </SectionState>
      <SectionState query={summary} skeletonHeight={132}>
        {(data) => (
          <KpiCard
            label="실효 수수료율"
            value={formatPercentBps(data.fees.effectiveRateBps.value)}
            compare={data.fees.effectiveRateBps}
            comparisonLabel={compare}
            goodDirection="none"
            hint="발생 수수료 ÷ 완료 원금 (업체 전체는 원금 가중 평균)"
            sub={[`건당 평균 ${formatWon(data.fees.avgFeePerExchange.value)}`]}
          />
        )}
      </SectionState>
      <SectionState query={summary} skeletonHeight={132}>
        {(data) => (
          <KpiCard
            label="충전 원금"
            value={formatWon(data.exchanges.CHARGE.completedAmount.value)}
            compare={data.exchanges.CHARGE.completedAmount}
            comparisonLabel={compare}
            hint="완료된 충전의 원금 합"
            sub={[
              `환전 ${formatWon(data.exchanges.REDEEM.completedAmount.value)}`,
              `순 유입 ${formatWon(data.exchanges.netFlow.value)}`,
            ]}
          />
        )}
      </SectionState>
      <SectionState query={receivables} skeletonHeight={132}>
        {(data) => {
          const oldest = data.items
            .map((item) => item.oldestAccruedAt)
            .filter((at): at is string => Boolean(at))
            .sort()[0]
          // 정산서 전 수수료 + 정산서 미납 (AD-7 B). accrued는 일부 입금분까지 포함해 쓰지 않는다
          const owed = (
            BigInt(data.total.unbilledAmount) + BigInt(data.total.totalDue)
          ).toString()
          return (
            <KpiCard
              label="받을 돈"
              value={formatWon(owed)}
              badge={<Badge>{dashboardLabels.nowBasis}</Badge>}
              hint="정산서 전 수수료 + 정산서 미납 — 기간과 관계없이 지금 값"
              sub={[
                `정산서 전 ${formatWon(data.total.unbilledAmount)} · 미납 ${formatWon(data.total.totalDue)}`,
                data.total.overdueAmount !== '0'
                  ? `기한 지남 ${formatWon(data.total.overdueAmount)}`
                  : oldest
                    ? `가장 오래된 건 ${daysSince(oldest)}일 전`
                    : '쌓인 건 없음',
              ]}
            />
          )
        }}
      </SectionState>
    </div>
  )
}
