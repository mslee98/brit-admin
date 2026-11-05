import {
  Badge,
  Button,
  DataNotice,
  DataTable,
  EmptyState,
  FilterBar,
  FilterChip,
  Input,
  LinkCell,
  PageHeader,
  Pagination,
  Select,
  SummaryMetricCard,
} from '@/design-system'
import { CreatePartnerDrawer } from '@/features/partners/drawers/CreatePartnerDrawer'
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
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

type StatusFilter = PartnerStatus | 'ALL'

export function PartnersPage() {
  const navigate = useNavigate()
  const canManage = canManagePartners()
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, error, isError } = useQuery({
    queryKey: ['partners', keyword, status, page],
    queryFn: () =>
      partnersApi.search({
        keyword,
        status,
        page,
        size: PAGE_SIZE,
      }),
    enabled: canManage,
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0
  const counts = useMemo(() => {
    const totalCount = rows.length
    const activeCount = rows.filter((r) => r.status === 'ACTIVE').length
    const suspendedCount = rows.filter((r) => r.status === 'SUSPENDED').length
    const terminatedCount = rows.filter((r) => r.status === 'TERMINATED').length
    return { totalCount, activeCount, suspendedCount, terminatedCount }
  }, [rows])

  const chips = getActiveChips({ keyword, status })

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
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={partnerLabels.pageTitle}
        description={partnerLabels.pageDescription}
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            {partnerLabels.createCta}
          </Button>
        }
      />
      <DataNotice>
        {partnerLabels.listNotice}{' '}
        <strong className="font-medium text-text">현재 페이지</strong> 기준이에요.
      </DataNotice>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryMetricCard
          label={partnerLabels.metricAll}
          value={counts.totalCount}
          hint="현재 페이지"
          selected={status === 'ALL'}
          onClick={() => {
            setStatus('ALL')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={partnerLabels.metricActive}
          value={counts.activeCount}
          hint="현재 페이지"
          selected={status === 'ACTIVE'}
          onClick={() => {
            setStatus('ACTIVE')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={partnerLabels.metricSuspended}
          value={counts.suspendedCount}
          hint="현재 페이지"
          selected={status === 'SUSPENDED'}
          onClick={() => {
            setStatus('SUSPENDED')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={partnerLabels.metricTerminated}
          value={counts.terminatedCount}
          hint="현재 페이지"
          selected={status === 'TERMINATED'}
          onClick={() => {
            setStatus('TERMINATED')
            setPage(1)
          }}
        />
      </div>
      <FilterBar
        onReset={() => {
          setKeyword('')
          setStatus('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder="코드, 업체명, 연락처"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          className="max-w-xs"
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusFilter)
            setPage(1)
          }}
        >
          <option value="ALL">{partnerLabels.filterStatusAll}</option>
          <option value="ACTIVE">{partnerLabels.metricActive}</option>
          <option value="SUSPENDED">{partnerLabels.metricSuspended}</option>
          <option value="TERMINATED">{partnerLabels.metricTerminated}</option>
        </Select>
      </FilterBar>
      {chips.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <FilterChip key={chip} label={chip} />
          ))}
        </div>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <>
          <DataTable<Partner>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/partners/${r.id}`)}
            columns={[
              {
                key: 'name',
                header: partnerLabels.colName,
                render: (r) => (
                  <LinkCell to={`/partners/${r.id}`}>
                    <span className="font-medium">{r.name}</span>
                  </LinkCell>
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
  )
}

function getActiveChips(input: {
  keyword: string
  status: StatusFilter
}): string[] {
  const chips: string[] = []
  if (input.keyword.trim()) chips.push(`검색: ${input.keyword.trim()}`)
  if (input.status === 'ACTIVE') chips.push(partnerLabels.metricActive)
  if (input.status === 'SUSPENDED') chips.push(partnerLabels.metricSuspended)
  if (input.status === 'TERMINATED') chips.push(partnerLabels.metricTerminated)
  return chips
}
