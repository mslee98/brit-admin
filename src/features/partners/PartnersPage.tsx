import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
} from '@/design-system'
import { CreatePartnerDrawer } from '@/features/partners/drawers/CreatePartnerDrawer'
import { PartnerSidePanel } from '@/features/partners/PartnerSidePanel'
import {
  partnerLabels,
  partnerStatusLabel,
  partnerStatusTone,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { ApiError } from '@/shared/api/types'
import { canManagePartners } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { Partner, PartnerStatus } from '@/shared/types/partner'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

type StatusFilter = PartnerStatus | 'ALL'

/** `selected` = 패널로 연 업체 id — 필터·페이지를 유지한다 */
const LIST_DEFAULTS = { keyword: '', status: 'ALL', selected: '' }

export function PartnersPage() {
  const navigate = useNavigate()
  const canManage = canManagePartners()
  const list = useListParams(LIST_DEFAULTS)
  const keyword = list.values.keyword
  const setKeyword = (v: string) => list.set({ keyword: v })
  const status = list.values.status as StatusFilter
  const setStatus = (v: string) => list.set({ status: v })
  const page = list.page
  const setPage = list.setPage
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, error, isError, refetch, isPlaceholderData } =
    useQuery({
    queryKey: ['partners', keyword, status, page],
    queryFn: () =>
      partnersApi.search({
        keyword,
        status,
        page,
        size: PAGE_SIZE,
      }),
    enabled: canManage,
    placeholderData: keepPreviousData,
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  const selection = useListSelection({
    rows,
    rowKey: (r) => r.id,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const { selected, selectedRow } = selection


  if (!canManage) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={partnerLabels.pageTitle}
          description={partnerLabels.pageDescription}
        />
        <EmptyState
          title={partnerLabels.emptyNoPermissionTitle}
          description={partnerLabels.emptyNoPermissionDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  if (isError && error instanceof ApiError && error.statusCode === 403) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={partnerLabels.pageTitle}
          description={partnerLabels.pageDescription}
        />
        <EmptyState
          title={partnerLabels.emptyForbiddenTitle}
          description={partnerLabels.emptyForbiddenDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  return (
    <ListDetailLayout
      panel={
        selected ? (
          <PartnerSidePanel
            key={selected}
            partnerId={selected}
            row={selectedRow}
            onClose={selection.close}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={partnerLabels.pageTitle}
          actions={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              {partnerLabels.createCta}
            </Button>
          }
        />
        <FilterBar onReset={() => list.set({ keyword: '', status: 'ALL' })}>
          <SearchInput
            placeholder="코드, 업체명, 연락처"
            value={keyword}
            onSearch={setKeyword}
            className="max-w-xs"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter)
            }}
          >
            <option value="ALL">{partnerLabels.filterStatusAll}</option>
            <option value="ACTIVE">{partnerLabels.metricActive}</option>
            <option value="SUSPENDED">{partnerLabels.metricSuspended}</option>
            <option value="TERMINATED">{partnerLabels.metricTerminated}</option>
          </Select>
        </FilterBar>
        {isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : isError ? (
          <ListError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable<Partner>
              rows={rows}
              stale={isPlaceholderData}
              rowKey={(r) => r.id}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(r.id)}
              columns={[
                {
                  key: 'name',
                  header: partnerLabels.colName,
                  render: (r) => (
                    <span className="font-semibold text-text">{r.name}</span>
                  ),
                },
                {
                  key: 'code',
                  header: partnerLabels.colCode,
                  render: (r) => (
                    <span className="font-mono text-sm">{r.code}</span>
                  ),
                },
                {
                  key: 'status',
                  header: partnerLabels.colStatus,
                  render: (r) => (
                    <Badge tone={partnerStatusTone[r.status]}>
                      {partnerStatusLabel(r.status)}
                    </Badge>
                  ),
                },
                {
                  key: 'contact',
                  header: partnerLabels.colContact,
                  render: (r) => (
                    <span className="text-sm">
                      {r.contactName}
                      <span className="text-text-secondary">
                        {' '}
                        · {r.contactPhone}
                      </span>
                    </span>
                  ),
                },
                {
                  key: 'updated',
                  header: partnerLabels.colUpdated,
                  render: (r) => formatDateTime(r.updatedAt),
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
        <CreatePartnerDrawer
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={(id) => navigate(`/partners/${id}`)}
        />
      </div>
    </ListDetailLayout>
  )
}

