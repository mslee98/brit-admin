import { KpiCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { formatPercentBps } from '@/features/dashboard/lib/dashboardCopy'
import { formatCoin, formatCount } from '@/features/dashboard/lib/format'
import { useMemberSummary } from '@/features/dashboard/lib/memberQueries'
import {
  comparisonLabel,
  listRangeQuery,
  useDashboardPeriodContext,
} from '@/features/dashboard/lib/period'

/**
 * ① 핵심 수치 — 완료 · 수요 · 공급 · 실패 · 분쟁.
 * 링크는 같은 기준(생성일)으로 거르는 주문 목록에만 단다. 완료·취소·분쟁은 시각 기준이 달라 링크하지 않는다.
 */
export function MemberKpiSection() {
  const period = useDashboardPeriodContext()
  const summary = useMemberSummary(period.params)
  const compare = comparisonLabel(period.period)
  const range = listRangeQuery(period)

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <SectionState query={summary} skeletonHeight={132}>
        {({ trades }) => (
          <KpiCard
            label="완료 거래"
            value={formatCount(trades.completed.count.value)}
            compare={trades.completed.count}
            comparisonLabel={compare}
            sub={[
              formatCoin(trades.completed.coinAmount.value),
              `거래 회원 ${trades.traders.value.toLocaleString('ko-KR')}명`,
            ]}
          />
        )}
      </SectionState>
      <SectionState query={summary} skeletonHeight={132}>
        {({ orders }) => (
          <KpiCard
            label="구매 주문 (수요)"
            value={formatCount(orders.buyCreated.count.value)}
            compare={orders.buyCreated.count}
            comparisonLabel={compare}
            sub={[formatCoin(orders.buyCreated.coinAmount.value)]}
            to={`/orders?tab=buy&${range}`}
          />
        )}
      </SectionState>
      <SectionState query={summary} skeletonHeight={132}>
        {({ orders }) => (
          <KpiCard
            label="판매 등록 (공급)"
            value={formatCount(orders.sellListed.count.value)}
            compare={orders.sellListed.count}
            comparisonLabel={compare}
            sub={[formatCoin(orders.sellListed.coinAmount.value)]}
            to={`/orders?tab=sell&${range}`}
          />
        )}
      </SectionState>
      <SectionState query={summary} skeletonHeight={132}>
        {({ trades }) => (
          <KpiCard
            label="거래 취소"
            value={formatCount(trades.cancelled.count.value)}
            compare={trades.cancelled.count}
            comparisonLabel={compare}
            goodDirection="down"
            sub={[
              `입금 기한 초과 ${trades.paymentTimedOut.count.value.toLocaleString('ko-KR')}`,
              `판매자 확인 초과 ${trades.sellerConfirmTimedOut.count.value.toLocaleString('ko-KR')}`,
            ]}
          />
        )}
      </SectionState>
      <SectionState query={summary} skeletonHeight={132}>
        {({ disputes, trades }) => (
          <KpiCard
            label="분쟁"
            value={formatCount(disputes.opened.value)}
            compare={disputes.opened}
            comparisonLabel={compare}
            goodDirection="down"
            hint={`분쟁률 = 접수 분쟁 ÷ 생성 거래 (${disputes.opened.value} / ${trades.created.count.value})`}
            sub={[
              `분쟁률 ${formatPercentBps(disputes.rateBps.value)}`,
              `해결 ${disputes.resolved.value.toLocaleString('ko-KR')}건`,
            ]}
          />
        )}
      </SectionState>
    </div>
  )
}
