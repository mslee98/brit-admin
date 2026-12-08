import {
  Badge,
  DataTable,
  EmptyState,
  FilterBar,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SummaryMetricCard,
} from '@/design-system'
import {
  partnerExchangeStatusLabel,
  reconLabels,
  reconPriorityLabel,
  reconPriorityTone,
} from '@/features/partners/lib/partnersCopy'
import {
  externalResultLabel,
  reconJobStatusLabel,
} from '@/features/partners/lib/reconDisplay'
import { ReconSidePanel } from '@/features/partners/recon/ReconSidePanel'
import { partnersApi } from '@/shared/api/partners'
import { ApiError } from '@/shared/api/types'
import { canManagePartners } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { ReconciliationQueueItem } from '@/shared/types/partner'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

/** `selected` = `업체ID/전환ID` — 패널로 연 전환. 필터·페이지를 유지한다 */
const LIST_DEFAULTS = { partnerId: '', includeStale: 'true', selected: '' }

const rowSelectKey = (r: ReconciliationQueueItem) =>
  `${r.partnerId}/${r.exchangeId}`

export function ReconciliationsPage() {
  const navigate = useNavigate()
  const canManage = canManagePartners()
  const list = useListParams(LIST_DEFAULTS)
  const partnerId = list.values.partnerId
  const setPartnerId = (v: string) => list.set({ partnerId: v })
  const includeStale = list.values.includeStale
  const setIncludeStale = (v: string) => list.set({ includeStale: v })
  const page = list.page
  const setPage = list.setPage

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
    placeholderData: keepPreviousData,
  })

  const rows = listQuery.data?.items ?? []
  const total = listQuery.data?.pagination.totalItems ?? 0

  const selection = useListSelection({
    rows,
    rowKey: rowSelectKey,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const { selected, selectedRow } = selection
  const [selPartnerId = '', selExchangeId = ''] = selected.split('/')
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
    <ListDetailLayout
      width="wide"
      panel={
        selPartnerId && selExchangeId ? (
          <ReconSidePanel
            key={selected}
            partnerId={selPartnerId}
            exchangeId={selExchangeId}
            row={selectedRow}
            onClose={selection.close}
            onSettled={selection.openNext}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader title={reconLabels.pageTitle} />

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
          onReset={() => list.set({ partnerId: '', includeStale: 'true' })}
        >
          <SearchInput
            placeholder={reconLabels.filterPartnerId}
            value={partnerId}
            onSearch={setPartnerId}
            className="max-w-xs"
          />
          <Select
            value={includeStale}
            onChange={(e) => {
              setIncludeStale(e.target.value)
            }}
          >
            <option value="true">{reconLabels.filterIncludeStale}</option>
            <option value="false">{reconLabels.filterReconOnly}</option>
          </Select>
        </FilterBar>

        {listQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : listQuery.isError ? (
          <ListError
            error={listQuery.error}
            onRetry={() => void listQuery.refetch()}
          />
        ) : (
          <>
            <DataTable<ReconciliationQueueItem>
              rows={rows}
              stale={listQuery.isPlaceholderData}
              rowKey={rowSelectKey}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(rowSelectKey(r))}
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
                    <span className="font-semibold text-text">
                      {row.exchangeNumber}
                    </span>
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
                  align: 'right',
                  render: (row) => formatCoinAmount(row.amount),
                },
                {
                  key: 'status',
                  header: reconLabels.colStatus,
                  render: (row) => partnerExchangeStatusLabel(row.status),
                },
                {
                  key: 'external',
                  header: reconLabels.colExternal,
                  render: (row) => externalResultLabel(row.externalResultStatus),
                },
                {
                  key: 'job',
                  header: reconLabels.colJob,
                  render: (row) => reconJobStatusLabel(row.jobStatus),
                },
                {
                  key: 'age',
                  header: reconLabels.colAge,
                  align: 'right',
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
    </ListDetailLayout>
  )
}
