import { WidgetCard } from '@/design-system'
import { RevenueWaterfall } from '@/features/dashboard/components/RevenueWaterfall'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { usePartnerSummary } from '@/features/dashboard/lib/partnerQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'

/** ② 수익 분해 — 계약 기준 − 프로모션 할인 = 발생 */
export function PartnerRevenueSection() {
  const period = useDashboardPeriodContext()
  const summary = usePartnerSummary(period.params)
  return (
    <WidgetCard title="수익 분해" description="계약 요율로 받았을 수수료와 실제 발생한 수수료" fill>
      <SectionState query={summary} skeletonHeight={120}>
        {(data) => <RevenueWaterfall fees={data.fees} />}
      </SectionState>
    </WidgetCard>
  )
}
