import { Badge, DataTable, SegmentedControl, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  isCountRank,
  TOP_RANK_OPTIONS,
} from '@/features/dashboard/lib/dashboardCopy'
import { formatCoin, formatCount } from '@/features/dashboard/lib/format'
import { useMemberTop } from '@/features/dashboard/lib/memberQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import { useListParams } from '@/shared/hooks/useListParams'
import type { MemberTopRank } from '@/shared/types/dashboard'
import { useNavigate } from 'react-router-dom'

/** ⑦ 회원 상위 — 기준은 주소(`?rank=`)에, 행을 누르면 사용자 상세 */
export function MemberTopSection() {
  const period = useDashboardPeriodContext()
  const list = useListParams({ rank: 'BUY' })
  const rank = list.values.rank as MemberTopRank
  const top = useMemberTop(period.params, rank)
  const navigate = useNavigate()
  const byCount = isCountRank(rank)

  return (
    <WidgetCard
      title="회원 상위 10"
      description="완료 구매·판매 금액, 관련 분쟁·취소 건수 순"
      action={
        <SegmentedControl
          aria-label="순위 기준"
          value={rank}
          onChange={(value) => list.set({ rank: value }, { keepPage: true })}
          options={TOP_RANK_OPTIONS}
        />
      }
    >
      <SectionState query={top} skeletonHeight={240}>
        {(data) => (
          <div>
            <DataTable
              rows={data.items}
              rowKey={(row) => row.userId}
              onRowClick={(row) => navigate(`/users/${row.userId}`)}
              empty={
                <p className="py-6 text-center text-sm text-text-tertiary">
                  {dashboardLabels.noData}
                </p>
              }
              columns={[
                {
                  key: 'rank',
                  header: '순위',
                  align: 'right',
                  render: (row) => data.items.indexOf(row) + 1,
                },
                {
                  key: 'member',
                  header: '회원',
                  render: (row) => (
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      {row.name ?? '이름 없음'}
                      <span className="text-text-tertiary">{row.loginId}</span>
                      {row.firstTradeInRange ? <Badge tone="brand">첫 거래</Badge> : null}
                    </span>
                  ),
                },
                {
                  key: 'count',
                  header: byCount ? '건수' : '거래 수',
                  align: 'right',
                  render: (row) => formatCount(row.count),
                },
                {
                  key: 'amount',
                  header: '금액',
                  align: 'right',
                  render: (row) => (
                    <span className="whitespace-nowrap">{formatCoin(row.coinAmount)}</span>
                  ),
                },
              ]}
            />
            <p className="mt-3 text-sm text-text-secondary">
              이 기간에 처음 거래한 회원 {data.newTraders.toLocaleString('ko-KR')}명
            </p>
          </div>
        )}
      </SectionState>
    </WidgetCard>
  )
}
