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
import { CreateBankDrawer } from '@/features/banks/drawers/CreateBankDrawer'
import { BankSidePanel } from '@/features/banks/BankSidePanel'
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
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

type BoolFilter = 'ALL' | 'true' | 'false'

/** `selected` = 패널로 연 은행 id — 필터·페이지를 유지한다 */
const LIST_DEFAULTS = { keyword: '', isActive: 'ALL', selected: '' }

export function BanksPage() {
  const navigate = useNavigate()
  const canList = canListBanks()
  const canWrite = canWriteBanks()

  const list = useListParams(LIST_DEFAULTS)
  const keyword = list.values.keyword
  const setKeyword = (v: string) => list.set({ keyword: v })
  const isActive = list.values.isActive as BoolFilter
  const setIsActive = (v: string) => list.set({ isActive: v })
  const page = list.page
  const setPage = list.setPage
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, error, isError, refetch, isPlaceholderData } =
    useQuery({
    queryKey: ['banks', keyword, isActive, page],
    queryFn: () =>
      banksApi.search({
        keyword,
        isActive: isActive === 'ALL' ? 'ALL' : isActive === 'true',
        page,
        size: PAGE_SIZE,
      }),
    enabled: canList,
    placeholderData: keepPreviousData,
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  const selection = useListSelection({
    rows,
    rowKey: (r) => String(r.id),
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const { selected, selectedRow } = selection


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
    <ListDetailLayout
      panel={
        selected ? (
          <BankSidePanel
            key={selected}
            bankId={Number(selected)}
            row={selectedRow}
            onClose={selection.close}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={bankLabels.pageTitle}
          actions={
            canWrite ? (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                {bankLabels.createCta}
              </Button>
            ) : null
          }
        />
        <FilterBar onReset={() => list.set({ keyword: '', isActive: 'ALL' })}>
          <SearchInput
            placeholder="코드, 은행명"
            value={keyword}
            onSearch={setKeyword}
            className="max-w-xs"
          />
          <Select
            value={isActive}
            onChange={(e) => {
              setIsActive(e.target.value as BoolFilter)
            }}
          >
            <option value="ALL">{bankLabels.filterStatusAll}</option>
            <option value="true">{bankLabels.metricActive}</option>
            <option value="false">{bankLabels.metricInactive}</option>
          </Select>
        </FilterBar>
        {isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : isError ? (
          <ListError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable<Bank>
              rows={rows}
              stale={isPlaceholderData}
              rowKey={(r) => String(r.id)}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(String(r.id))}
              columns={[
                {
                  key: 'name',
                  header: bankLabels.colBank,
                  render: (r) => (
                    <span className="flex items-center gap-2">
                      <BankIcon bank={r} />
                      <span className="font-semibold text-text">{r.name}</span>
                    </span>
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
          onCreated={(id) => list.set({ selected: String(id) }, { keepPage: true })}
        />
      </div>
    </ListDetailLayout>
  )
}

