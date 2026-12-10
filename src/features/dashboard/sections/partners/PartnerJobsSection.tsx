import { Badge, DataTable, RelativeTime, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  jobAbnormalKindLabel,
} from '@/features/dashboard/lib/dashboardCopy'
import { usePartnerJobs } from '@/features/dashboard/lib/partnerQueries'
import type {
  PartnerDashboardJobs,
  PartnerJobAbnormalKind,
} from '@/shared/types/dashboard'
import { useNavigate } from 'react-router-dom'

type JobRow = PartnerDashboardJobs['items'][number]

const COUNT_TONE: Record<PartnerJobAbnormalKind, 'danger' | 'warning' | 'neutral'> = {
  FAILED: 'danger',
  MANUAL_REVIEW: 'warning',
  RETRYING: 'warning',
  PAUSED: 'neutral',
}

function CountCell({ kind, count }: { kind: PartnerJobAbnormalKind; count: number }) {
  if (count === 0) return <span className="text-text-tertiary">—</span>
  return <Badge tone={COUNT_TONE[kind]}>{count.toLocaleString('ko-KR')}건</Badge>
}

/** 행을 누르면 손댈 작업(긴급 중단 보류가 아닌 것) 중 가장 오래된 거래의 결과 확인 화면으로 */
function firstActionPath(row: JobRow): string {
  const ref = row.refs.find((item) => item.kind !== 'PAUSED') ?? row.refs[0]
  return ref
    ? `/partners/${row.partnerId}/exchanges/${ref.exchangeId}/recon`
    : `/partners/${row.partnerId}?tab=exchanges`
}

/** ⑨ 지급 작업 이상 — 멈춤·업체 결과 확인 대기·오류 반복·긴급 중단 보류, 기간과 관계없이 지금 값 */
export function PartnerJobsSection() {
  const jobs = usePartnerJobs()
  const navigate = useNavigate()
  return (
    <WidgetCard
      title="지급 작업 이상"
      description="멈췄거나 같은 오류를 반복하는 업체 지급 작업"
      action={<Badge>{dashboardLabels.nowBasis}</Badge>}
      fill
    >
      <SectionState query={jobs} skeletonHeight={120}>
        {(data) => (
          <DataTable
            rows={data.items}
            rowKey={(row) => row.partnerId}
            onRowClick={(row) => navigate(firstActionPath(row))}
            empty={
              <p className="py-6 text-center text-sm text-text-tertiary">
                {dashboardLabels.allClear}
              </p>
            }
            columns={[
              { key: 'name', header: '업체', render: (row) => row.partnerName },
              {
                key: 'failed',
                header: jobAbnormalKindLabel('FAILED'),
                align: 'right',
                render: (row) => <CountCell kind="FAILED" count={row.failed} />,
              },
              {
                key: 'manualReview',
                header: jobAbnormalKindLabel('MANUAL_REVIEW'),
                align: 'right',
                render: (row) => (
                  <CountCell kind="MANUAL_REVIEW" count={row.manualReview} />
                ),
              },
              {
                key: 'retrying',
                header: jobAbnormalKindLabel('RETRYING'),
                align: 'right',
                render: (row) => <CountCell kind="RETRYING" count={row.retrying} />,
              },
              {
                key: 'paused',
                header: jobAbnormalKindLabel('PAUSED'),
                align: 'right',
                render: (row) => <CountCell kind="PAUSED" count={row.paused} />,
              },
              {
                key: 'oldest',
                header: '가장 오래 머문 건',
                align: 'right',
                render: (row) => <RelativeTime iso={row.oldestSince} />,
              },
            ]}
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
