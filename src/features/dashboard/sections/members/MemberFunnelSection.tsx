import { FunnelBar, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { formatDuration } from '@/features/dashboard/lib/dashboardCopy'
import { useMemberHealth } from '@/features/dashboard/lib/memberQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'

/** ⑤ 퍼널 — 기간 안에 만든 구매 주문이 지금 어디까지 갔는지 + 완료 거래 단계별 시간 */
export function MemberFunnelSection() {
  const period = useDashboardPeriodContext()
  const health = useMemberHealth(period.params)
  return (
    <WidgetCard title="거래 퍼널" description="기간 안에 만든 구매 주문 기준 (지금 상태까지)" fill>
      <SectionState query={health} skeletonHeight={200}>
        {({ funnel, stageMedians, matchAttempts }) => (
          <FunnelBar
            steps={[
              { label: '구매 주문', count: funnel.buyOrders },
              { label: '매칭', count: funnel.matched },
              { label: '거래 생성', count: funnel.tradeCreated },
              { label: '입금 알림', count: funnel.paymentReported },
              { label: '완료', count: funnel.completed },
            ]}
            footer={
              <div className="flex flex-col gap-0.5">
                <span title="기간 안에 완료된 거래의 단계별 걸린 시간 (중앙값)">
                  생성→입금 {formatDuration(stageMedians.createdToReported.value)} · 입금→확인{' '}
                  {formatDuration(stageMedians.reportedToConfirmed.value)} · 확인→완료{' '}
                  {formatDuration(stageMedians.confirmedToCompleted.value)}
                </span>
                <span className="text-caption text-text-tertiary">
                  매칭 시도 {matchAttempts.value.toLocaleString('ko-KR')}회 (추천 제외)
                </span>
              </div>
            }
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
