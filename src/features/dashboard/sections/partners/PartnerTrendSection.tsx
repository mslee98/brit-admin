import { SegmentedControl, WidgetCard } from '@/design-system'
import { TrendChart, type TrendSeries } from '@/design-system/TrendChart'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { bucketKeyLabel } from '@/features/dashboard/lib/format'
import { usePartnerSeries } from '@/features/dashboard/lib/partnerQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import { formatCompactNumber, formatCount, formatWon } from '@/shared/lib/utils'
import { useState } from 'react'

type Metric = 'fee' | 'gross' | 'count'

const METRICS: Array<{ value: Metric; label: string }> = [
  { value: 'fee', label: '수수료' },
  { value: 'gross', label: '원금' },
  { value: 'count', label: '건수' },
]

/** 단위가 다른 값은 한 차트에 섞지 않고 보기로 나눈다 (축 하나) */
const SERIES: Record<Metric, TrendSeries[]> = {
  fee: [
    { key: 'feeCharge', label: '충전 수수료', kind: 'bar', stackId: 'fee' },
    { key: 'feeRedeem', label: '환전 수수료', kind: 'bar', stackId: 'fee' },
    { key: 'promotionDiscount', label: '프로모션 할인', kind: 'line' },
  ],
  gross: [
    { key: 'grossCharge', label: '충전 원금', kind: 'bar', stackId: 'gross' },
    { key: 'grossRedeem', label: '환전 원금', kind: 'bar', stackId: 'gross' },
  ],
  count: [
    { key: 'countCharge', label: '충전 건수', kind: 'bar', stackId: 'count' },
    { key: 'countRedeem', label: '환전 건수', kind: 'bar', stackId: 'count' },
  ],
}

/** ④ 수익 추이 — 기간 단위에 맞춘 칸 (일→최근 14일, 주·월→일별, 누적→최근 12달) */
export function PartnerTrendSection() {
  const period = useDashboardPeriodContext()
  const series = usePartnerSeries(period.series)
  const [metric, setMetric] = useState<Metric>('fee')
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
              feeCharge: Number(item.feeCharge),
              feeRedeem: Number(item.feeRedeem),
              promotionDiscount: Number(item.promotionDiscount),
              grossCharge: Number(item.grossCharge),
              grossRedeem: Number(item.grossRedeem),
              countCharge: item.countCharge,
              countRedeem: item.countRedeem,
            }))}
            series={SERIES[metric]}
            formatValue={metric === 'count' ? formatCount : formatWon}
            formatAxis={formatCompactNumber}
            formatKey={(key) => bucketKeyLabel(bucket, key)}
            ariaLabel={`업체 ${METRICS.find((m) => m.value === metric)?.label} 추이`}
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
