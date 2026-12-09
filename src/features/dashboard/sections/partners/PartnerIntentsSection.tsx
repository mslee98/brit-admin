import { FunnelBar, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { formatWon } from '@/features/dashboard/lib/format'
import { usePartnerSummary } from '@/features/dashboard/lib/partnerQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'

/** ⑦ 전환율 — 업체가 만든 요청(Intent)이 승인·완료까지 간 비율 */
export function PartnerIntentsSection() {
  const period = useDashboardPeriodContext()
  const summary = usePartnerSummary(period.params)
  return (
    <WidgetCard title="전환율" description="기간 안에 만든 충전·환전 요청" fill>
      <SectionState query={summary} skeletonHeight={160}>
        {({ intents }) => (
          <FunnelBar
            steps={[
              { label: '요청', count: intents.created },
              { label: '회원 승인', count: intents.authorized },
              { label: '완료', count: intents.completed },
            ]}
            footer={
              <span className="tabular-nums">
                만료 {intents.expired.toLocaleString('ko-KR')} · 취소{' '}
                {intents.cancelled.toLocaleString('ko-KR')} · 실패{' '}
                {intents.failed.toLocaleString('ko-KR')}
                <span title="만료·취소·실패한 요청에 매겨져 있던 수수료 합 (추정)">
                  {' '}
                  · 놓친 수수료 ≈ {formatWon(intents.missedFeeEstimate)}
                </span>
              </span>
            }
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
