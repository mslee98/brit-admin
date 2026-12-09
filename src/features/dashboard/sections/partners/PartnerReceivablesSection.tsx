import { Badge, DataTable, RelativeTime, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  settlementCycleLabel,
} from '@/features/dashboard/lib/dashboardCopy'
import { formatWon } from '@/features/dashboard/lib/format'
import { usePartnerReceivables } from '@/features/dashboard/lib/partnerQueries'
import { useNavigate } from 'react-router-dom'

/** ⑧ 받을 돈 업체별 — 정산 전 발생 수수료, 기간과 관계없이 지금 값 */
export function PartnerReceivablesSection() {
  const receivables = usePartnerReceivables()
  const navigate = useNavigate()
  return (
    <WidgetCard
      title="받을 돈"
      description="정산 전 수수료"
      action={<Badge>{dashboardLabels.nowBasis}</Badge>}
      fill
    >
      <SectionState query={receivables} skeletonHeight={160}>
        {(data) => (
          <DataTable
            rows={data.items}
            rowKey={(row) => row.partnerId}
            onRowClick={(row) => navigate(`/partners/${row.partnerId}`)}
            empty={<p className="py-6 text-center text-sm text-text-tertiary">쌓인 수수료가 없어요</p>}
            columns={[
              { key: 'name', header: '업체', render: (row) => row.partnerName },
              {
                key: 'accrued',
                header: '미정산',
                align: 'right',
                render: (row) => (
                  <span className="whitespace-nowrap">
                    {formatWon(row.accrued)}
                    <span className="block text-caption text-text-tertiary">
                      {row.count.toLocaleString('ko-KR')}건 · {settlementCycleLabel(row.settlementCycle)}
                    </span>
                  </span>
                ),
              },
              {
                key: 'oldest',
                header: '가장 오래된 건',
                align: 'right',
                render: (row) =>
                  row.oldestAccruedAt ? <RelativeTime iso={row.oldestAccruedAt} /> : '—',
              },
            ]}
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
