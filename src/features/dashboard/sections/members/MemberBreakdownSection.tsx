import { BreakdownBars, Tabs, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  BREAKDOWN_TABS,
  breakdownKeyLabel,
  dashboardLabels,
  formatDuration,
  type BreakdownKind,
} from '@/features/dashboard/lib/dashboardCopy'
import { formatCoin } from '@/features/dashboard/lib/format'
import { useMemberBreakdowns } from '@/features/dashboard/lib/memberQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import { useState } from 'react'

/** ⑥ 사유·결말 — 탭으로 바꿔 보고, 아래 줄에 분쟁 처리 시간 */
export function MemberBreakdownSection() {
  const period = useDashboardPeriodContext()
  const breakdowns = useMemberBreakdowns(period.params)
  const [kind, setKind] = useState<BreakdownKind>('matchFailureReasons')

  return (
    <WidgetCard title="사유·결말" description="왜 빠지고, 어떻게 끝났는지" fill>
      <SectionState query={breakdowns} skeletonHeight={220}>
        {(data) => (
          <div>
            <Tabs
              items={BREAKDOWN_TABS}
              value={kind}
              onChange={(id) => setKind(id as BreakdownKind)}
              className="mb-4"
            />
            <BreakdownBars
              empty={dashboardLabels.noData}
              rows={data[kind].map((item) => ({
                key: item.key,
                label: breakdownKeyLabel(kind, item.key),
                count: item.count,
                amount: item.coinAmount ? formatCoin(item.coinAmount) : undefined,
              }))}
            />
            <p className="mt-4 border-t border-border pt-3 text-sm text-text-secondary">
              분쟁 해결 {formatDuration(data.disputeHandling.resolveMedianSeconds.value)} · 담당 배정{' '}
              {formatDuration(data.disputeHandling.unassignedMedianSeconds.value)} (중앙값) · 분쟁 2건
              이상 회원 {data.repeatDisputeMembers.value.toLocaleString('ko-KR')}명
            </p>
          </div>
        )}
      </SectionState>
    </WidgetCard>
  )
}
