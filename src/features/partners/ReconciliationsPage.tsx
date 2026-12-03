import {
  Badge,
  DataNotice,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  LinkCell,
  PageHeader,
  Pagination,
  Select,
  SummaryMetricCard,
} from '@/design-system'
import {
  reconLabels,
  reconPriorityLabel,
  reconPriorityTone,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { ApiError } from '@/shared/api/types'
import { canManagePartners } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { ReconciliationQueueItem } from '@/shared/types/partner'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

export function ReconciliationsPage() {
  const navigate = useNavigate()
  const canManage = canManagePartners()
  const [partnerId, setPartnerId] = useState('')
  const [includeStale, setIncludeStale] = useState('true')
  const [page, setPage] = useState(1)

  const metricsQuery = useQuery({
    queryKey: ['partner-recon-metrics'],
    queryFn: () => partnersApi.getReconMetrics(),
    enabled: canManage,
  })

  const listQuery = useQuery({
    queryKey: ['partner-reconciliations', partnerId, includeStale, page],
    queryFn: () =>
      partnersApi.listReconciliations({
        partnerId: partnerId.trim() || undefined,
        includeStale: includeStale === 'true',
        page,
        size: PAGE_SIZE,
      }),
    enabled: canManage,
  })

  const rows = listQuery.data?.items ?? []
  const total = listQuery.data?.pagination.totalItems ?? 0
  const metrics = metricsQuery.data

  if (!canManage) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={reconLabels.pageTitle}
          description={reconLabels.pageDescription}
        />
        <EmptyState
          title={reconLabels.emptyNoPermissionTitle}
          description={reconLabels.emptyNoPermissionDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  if (
    listQuery.isError &&
    listQuery.error instanceof ApiError &&
    listQuery.error.statusCode === 403
  ) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={reconLabels.pageTitle}
          description={reconLabels.pageDescription}
        />
        <EmptyState
          title={reconLabels.emptyForbiddenTitle}
          description={reconLabels.emptyForbiddenDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={reconLabels.pageTitle}
        description={reconLabels.pageDescription}
      />
      <DataNotice>{reconLabels.listNotice}</DataNotice>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SummaryMetricCard
          label={reconLabels.metricRecon}
          value={metrics?.reconciliationRequiredCount ?? '—'}
        />
        <SummaryMetricCard
          label={reconLabels.metricLocked}
          value={
            metrics ? formatCoinAmount(metrics.lockedAmountTotal) : '—'
          }
        />
        <SummaryMetricCard
          label={reconLabels.metricOldest}
          value={
            metrics?.oldestAgeMinutes == null
              ? '—'
              : `${metrics.oldestAgeMinutes}분`
          }
        />
        <SummaryMetricCard
          label={reconLabels.metricSucceededOpen}
          value={metrics?.partnerSucceededBritOpenCount ?? '—'}
        />
        <SummaryMetricCard
          label={reconLabels.metricWebhookFailed}
          value={metrics?.webhookDeliveryFailedCount ?? '—'}
        />
      </div>

      <FilterBar
        onReset={() => {
          setPartnerId('')
          setIncludeStale('true')
          setPage(1)
        }}
      >
        <Input
          placeholder={reconLabels.filterPartnerId}
          value={partnerId}
          onChange={(e) => {
            setPartnerId(e.target.value)
            setPage(1)
          }}
          className="max-w-xs"
        />
        <Select
          value={includeStale}
          onChange={(e) => {
            setIncludeStale(e.target.value)
            setPage(1)
          }}
        >
          <option value="true">{reconLabels.filterIncludeStale}</option>
          <option value="false">{reconLabels.filterReconOnly}</option>
        </Select>
      </FilterBar>

      {listQuery.isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <>
          <DataTable<ReconciliationQueueItem>
            rows={rows}
            rowKey={(r) => r.exchangeId}
            onRowClick={(row) =>
              navigate(
                `/partners/${row.partnerId}/exchanges/${row.exchangeId}/recon`,
              )
            }
            empty={
              <EmptyState
                title={reconLabels.emptyTitle}
                description={reconLabels.emptyDescription}
              />
            }
            columns={[
              {
                key: 'priority',
                header: reconLabels.colPriority,
                render: (row) => (
                  <Badge tone={reconPriorityTone[row.priority]}>
                    {reconPriorityLabel(row.priority)}
                  </Badge>
                ),
              },
              {
                key: 'exchange',
                header: reconLabels.colExchange,
                render: (row) => (
                  <LinkCell
                    to={`/partners/${row.partnerId}/exchanges/${row.exchangeId}/recon`}
                  >
                    {row.exchangeNumber}
                  </LinkCell>
                ),
              },
              {
                key: 'partner',
                header: reconLabels.colPartner,
                render: (row) => row.partnerName,
              },
              {
                key: 'amount',
                header: reconLabels.colAmount,
                render: (row) => formatCoinAmount(row.amount),
              },
              {
                key: 'status',
                header: reconLabels.colStatus,
                render: (row) => row.status,
              },
              {
                key: 'external',
                header: reconLabels.colExternal,
                render: (row) => row.externalResultStatus,
              },
              {
                key: 'job',
                header: reconLabels.colJob,
                render: (row) => row.jobStatus ?? '—',
              },
              {
                key: 'age',
                header: reconLabels.colAge,
                render: (row) => `${row.ageMinutes}분`,
              },
              {
                key: 'requested',
                header: reconLabels.colRequested,
                render: (row) => formatDateTime(row.requestedAt),
              },
            ]}
          />
          <Pagination
            page={page}
            size={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
