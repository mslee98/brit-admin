import { SegmentedControl, WidgetCard } from '@/design-system'
import { TrendChart, type TrendSeries } from '@/design-system/TrendChart'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { bucketKeyLabel } from '@/features/dashboard/lib/format'
import { useMemberSeries } from '@/features/dashboard/lib/memberQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import { formatCount, formatWon } from '@/shared/lib/utils'
import { useState } from 'react'

type Metric = 'amount' | 'count'

const METRICS: Array<{ value: Metric; label: string }> = [
  { value: 'amount', label: '완료 금액' },
  { value: 'count', label: '건수' },
]

/** 금액과 건수는 축이 달라 보기로 나눈다 */
const SERIES: Record<Metric, TrendSeries[]> = {
  amount: [{ key: 'completedCoinAmount', label: '완료 금액', kind: 'bar' }],
  count: [
    { key: 'completedCount', label: '완료', kind: 'bar' },
    { key: 'cancelledCount', label: '취소', kind: 'line' },
    { key: 'disputesOpened', label: '분쟁', kind: 'line' },
  ],
}

/** ④ 추이 — 일→최근 14일, 주·월→일별, 누적→최근 12달 */
export function MemberTrendSection() {
  const period = useDashboardPeriodContext()
  const series = useMemberSeries(period.series)
  const [metric, setMetric] = useState<Metric>('amount')
  const bucket = period.series.bucket

  return (
    <WidgetCard
      title="추이"
      description={
        period.period === 'DAY'
          ? '고른 날까지 최근 14일'
          : period.period === 'ALL'
            ? '최근 12달'
            : '고른 기간의 하루 단위'
      }
      action={
        <SegmentedControl
          aria-label="추이 값"
          value={metric}
          onChange={setMetric}
          options={METRICS}
        />
      }
      fill
    >
      <SectionState query={series} skeletonHeight={280}>
        {(data) => (
          <TrendChart
            rows={data.items.map((item) => ({
              key: item.key,
              completedCoinAmount: Number(item.completedCoinAmount),
              completedCount: item.completedCount,
              cancelledCount: item.cancelledCount,
              disputesOpened: item.disputesOpened,
            }))}
            series={SERIES[metric]}
            formatValue={metric === 'count' ? formatCount : formatWon}
            formatKey={(key) => bucketKeyLabel(bucket, key)}
            ariaLabel={`거래 ${METRICS.find((m) => m.value === metric)?.label} 추이`}
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
