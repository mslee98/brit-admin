import {
  Badge,
  Button,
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
import { CreateBankDrawer } from '@/features/banks/drawers/CreateBankDrawer'
import { BankIcon } from '@/features/banks/lib/BankIcon'
import {
  bankLabels,
  bankStatusLabel,
  formatDailyMaintenance,
} from '@/features/banks/lib/banksCopy'
import { banksApi } from '@/shared/api/banks'
import { ApiError } from '@/shared/api/types'
import { canListBanks, canWriteBanks } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { Bank } from '@/shared/types/bank'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

type BoolFilter = 'ALL' | 'true' | 'false'

export function BanksPage() {
  const navigate = useNavigate()
  const canList = canListBanks()
  const canWrite = canWriteBanks()

  const [keyword, setKeyword] = useState('')
  const [isActive, setIsActive] = useState<BoolFilter>('ALL')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, error, isError } = useQuery({
    queryKey: ['banks', keyword, isActive, page],
    queryFn: () =>
      banksApi.search({
        keyword,
        isActive: isActive === 'ALL' ? 'ALL' : isActive === 'true',
        page,
        size: PAGE_SIZE,
      }),
    enabled: canList,
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0
  const counts = useMemo(() => {
    const totalCount = rows.length
    const activeCount = rows.filter((r) => r.isActive).length
    const inactiveCount = rows.filter((r) => !r.isActive).length
    return { totalCount, activeCount, inactiveCount }
  }, [rows])

  const chips = getActiveChips({ keyword, isActive })

  if (!canList) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={bankLabels.pageTitle}
          description={bankLabels.pageDescription}
        />
        <EmptyState
          title={bankLabels.emptyNoPermissionTitle}
          description={bankLabels.emptyNoPermissionDescription}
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
          title={bankLabels.pageTitle}
          description={bankLabels.pageDescription}
        />
        <EmptyState
          title={bankLabels.emptyForbiddenTitle}
          description={bankLabels.emptyForbiddenDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={bankLabels.pageTitle}
        description={bankLabels.pageDescription}
        actions={
          canWrite ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              {bankLabels.createCta}
            </Button>
          ) : null
        }
      />
      <DataNotice>
        {bankLabels.listNotice} 요약 숫자는{' '}
        <strong className="font-medium text-text">현재 페이지</strong> 기준이에요.
      </DataNotice>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <SummaryMetricCard
          label={bankLabels.metricAll}
          value={counts.totalCount}
          hint="현재 페이지"
          selected={isActive === 'ALL'}
          onClick={() => {
            setIsActive('ALL')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={bankLabels.metricActive}
          value={counts.activeCount}
          hint="현재 페이지"
          selected={isActive === 'true'}
          onClick={() => {
            setIsActive('true')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={bankLabels.metricInactive}
          value={counts.inactiveCount}
          hint="현재 페이지"
          selected={isActive === 'false'}
          onClick={() => {
            setIsActive('false')
            setPage(1)
          }}
        />
      </div>
      <FilterBar
        onReset={() => {
          setKeyword('')
          setIsActive('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder="코드, 은행명"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          className="max-w-xs"
        />
        <Select
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value as BoolFilter)
            setPage(1)
          }}
        >
          <option value="ALL">{bankLabels.filterStatusAll}</option>
          <option value="true">{bankLabels.metricActive}</option>
          <option value="false">{bankLabels.metricInactive}</option>
        </Select>
      </FilterBar>
      {chips.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <span
              key={chip}
              className="inline-flex h-8 items-center rounded-full border border-border px-3 text-sm text-text-secondary"
            >
              {chip}
            </span>
          ))}
        </div>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <>
          <DataTable<Bank>
            rows={rows}
            rowKey={(r) => String(r.id)}
            onRowClick={(r) => navigate(`/banks/${r.id}`)}
            columns={[
              {
                key: 'name',
                header: bankLabels.colBank,
                render: (r) => (
                  <LinkCell to={`/banks/${r.id}`}>
                    <span className="flex items-center gap-2">
                      <BankIcon bank={r} />
                      <span className="font-medium">{r.name}</span>
                    </span>
                  </LinkCell>
                ),
              },
              {
                key: 'code',
                header: bankLabels.colCode,
                render: (r) => (
                  <span className="font-mono text-sm">{r.code}</span>
                ),
              },
              {
                key: 'maintenance',
                header: bankLabels.colMaintenance,
                render: (r) =>
                  formatDailyMaintenance(
                    r.dailyMaintenanceStart,
                    r.dailyMaintenanceEnd,
                  ),
              },
              {
                key: 'sort',
                header: bankLabels.colSort,
                render: (r) => r.sortOrder,
              },
              {
                key: 'status',
                header: bankLabels.colStatus,
                render: (r) => (
                  <Badge tone={r.isActive ? 'success' : 'neutral'}>
                    {bankStatusLabel(r.isActive)}
                  </Badge>
                ),
              },
              {
                key: 'updated',
                header: bankLabels.colUpdated,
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
      <CreateBankDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => navigate(`/banks/${id}`)}
      />
    </div>
  )
}

function getActiveChips(input: {
  keyword: string
  isActive: BoolFilter
}): string[] {
  const chips: string[] = []
  if (input.keyword.trim()) chips.push(`검색: ${input.keyword.trim()}`)
  if (input.isActive === 'true') chips.push(bankLabels.metricActive)
  if (input.isActive === 'false') chips.push(bankLabels.metricInactive)
  return chips
}
