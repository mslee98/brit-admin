import { Badge, DataTable, RelativeTime, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  settlementCycleLabel,
} from '@/features/dashboard/lib/dashboardCopy'
import { formatWon } from '@/features/dashboard/lib/format'
import { usePartnerReceivables } from '@/features/dashboard/lib/partnerQueries'
import { useNavigate } from 'react-router-dom'

/**
 * ⑧ 받을 돈 업체별 (P2 v0.9, AD-7 B) — 지금 값.
 * 정산서 전 = 아직 정산서에 없는 수수료, 이번 정산금 = 최근 정산서 잔액,
 * 기존 미납 = 그 전 정산서 잔액, 전체 미납 = 둘의 합.
 */
export function PartnerReceivablesSection() {
  const receivables = usePartnerReceivables()
  const navigate = useNavigate()
  return (
    <WidgetCard
      title="받을 돈"
      description="정산서 전 수수료와 정산서 미납"
      action={<Badge>{dashboardLabels.nowBasis}</Badge>}
      fill
    >
      <SectionState query={receivables} skeletonHeight={160}>
        {(data) => (
          <DataTable
            rows={data.items}
            rowKey={(row) => row.partnerId}
            onRowClick={(row) =>
              navigate(`/partners/${row.partnerId}?tab=settlement`)
            }
            empty={
              <p className="py-6 text-center text-sm text-text-tertiary">
                받을 돈이 없어요
              </p>
            }
            columns={[
              {
                key: 'name',
                header: '업체',
                render: (row) => (
                  <span>
                    {row.partnerName}
                    <span className="block text-caption text-text-tertiary">
                      {settlementCycleLabel(row.settlementCycle)}
                      {row.requiresReview ? ' · 정책 확인 필요' : ''}
                    </span>
                  </span>
                ),
              },
              {
                key: 'unbilled',
                header: '정산서 전',
                align: 'right',
                render: (row) => (
                  <span className="whitespace-nowrap">
                    {formatWon(row.unbilledAmount)}
                    <span className="block text-caption text-text-tertiary">
                      {row.unbilledCount.toLocaleString('ko-KR')}건
                      {row.oldestAccruedAt ? (
                        <>
                          {' · '}
                          <RelativeTime iso={row.oldestAccruedAt} />
                        </>
                      ) : null}
                    </span>
                  </span>
                ),
              },
              {
                key: 'current',
                header: '이번 정산금',
                align: 'right',
                hideWhenNarrow: true,
                render: (row) => formatWon(row.currentDue),
              },
              {
                key: 'prior',
                header: '기존 미납',
                align: 'right',
                hideWhenNarrow: true,
                render: (row) => formatWon(row.priorDue),
              },
              {
                key: 'total',
                header: '전체 미납',
                align: 'right',
                render: (row) => (
                  <span className="whitespace-nowrap">
                    {formatWon(row.totalDue)}
                    {row.overdueAmount !== '0' ? (
                      <span className="block text-caption text-danger">
                        기한 지남 {formatWon(row.overdueAmount)}
                      </span>
                    ) : null}
                  </span>
                ),
              },
            ]}
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
