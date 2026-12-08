import {
  Button,
  DataNotice,
  DataTable,
  EmptyState,
  FilterBar,
  ListError,
  PageHeader,
  RelativeTime,
  SearchInput,
} from '@/design-system'
import { bankChangeLabels } from '@/features/users/lib/bankCopy'
import { workbenchPath } from '@/features/workbench/workbenchTypes'
import { usersApi } from '@/shared/api/users'
import { formatAccountNumber, formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBankAccountSummary,
  BankAccountReviewListItem,
} from '@/shared/types/user'
import { useListParams } from '@/shared/hooks/useListParams'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'

/** 대기 큐는 보통 작아서 한 화면에 모은 뒤 클라이언트 검색 */
const FETCH_SIZE = 100

function accountLine(account: AdminBankAccountSummary | null | undefined): string {
  if (!account) return '—'
  const bank = account.bankName ?? account.bankCode
  return `${bank} · ${formatAccountNumber(account)}`
}

const LIST_DEFAULTS = { q: '' }

export function BankChangesPage() {
  const list = useListParams(LIST_DEFAULTS)
  const q = list.values.q
  const navigate = useNavigate()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bank-account-reviews', 1, FETCH_SIZE],
    queryFn: () => usersApi.listBankAccountReviews(1, FETCH_SIZE),
  })

  const rawRows = useMemo(() => data?.items ?? [], [data?.items])
  const apiTotal = data?.pagination.totalItems ?? 0
  const truncated = apiTotal > FETCH_SIZE

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return rawRows
    // 계좌번호는 '-' 유무와 상관없이 숫자로 찾는다
    const queryDigits = query.replace(/\D/g, '')
    return rawRows.filter((row) => {
      return (
        row.name.toLowerCase().includes(query) ||
        row.loginId.toLowerCase().includes(query) ||
        (row.nickname?.toLowerCase().includes(query) ?? false) ||
        (queryDigits !== '' &&
          formatAccountNumber(row).replace(/\D/g, '').includes(queryDigits)) ||
        (row.bankName?.toLowerCase().includes(query) ?? false) ||
        row.bankCode.toLowerCase().includes(query)
      )
    })
  }, [rawRows, q])


  /** 심사 확정은 워크벤치 한 곳에서만 한다 (docs/ops-review-2026-12-06.md §6.1) */
  function openReview(row: BankAccountReviewListItem) {
    navigate(
      workbenchPath('bank', row.bankAccountId, { userId: row.userId }),
    )
  }

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={bankChangeLabels.pageTitle}
      />

      {truncated ? (
        <DataNotice>
          대기 {apiTotal.toLocaleString('ko-KR')}건 중 앞 {FETCH_SIZE}건만
          불러왔어요. 검색은 불러온 범위 안에서만 적용돼요.
        </DataNotice>
      ) : null}

      <FilterBar onReset={list.reset}>
        <SearchInput
          placeholder={bankChangeLabels.filterPlaceholder}
          value={q}
          onSearch={(next) => list.set({ q: next })}
        />
      </FilterBar>

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : isError ? (
        <ListError error={error} onRetry={() => void refetch()} />
      ) : (
        <DataTable<BankAccountReviewListItem>
          rows={rows}
          rowKey={(r) => r.bankAccountId}
          empty={
            <EmptyState
              title={bankChangeLabels.emptyTitle}
              description={bankChangeLabels.emptyDescription}
            />
          }
          columns={[
            {
              key: 'user',
              header: bankChangeLabels.colUser,
              render: (r) => (
                <div>
                  <Link
                    to={`/users/${r.userId}?tab=accountReview`}
                    className="font-medium text-brand hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {r.name}
                  </Link>
                  <p className="text-sm text-text-tertiary">{r.loginId}</p>
                </div>
              ),
            },
            {
              key: 'pending',
              header: bankChangeLabels.colPendingAccount,
              render: (r) => (
                <div>
                  <p>{r.bankName ?? r.bankCode}</p>
                  <p className="text-sm text-text-tertiary">
                    {formatAccountNumber(r)}
                  </p>
                  <p className="text-sm text-text-tertiary">
                    예금주 {r.holderName}
                  </p>
                </div>
              ),
            },
            {
              key: 'active',
              header: bankChangeLabels.colActiveAccount,
              render: (r) => (
                <span className="text-sm text-text-secondary">
                  {accountLine(r.activeBankAccount)}
                </span>
              ),
            },
            {
              key: 'requested',
              header: bankChangeLabels.colRequestedAt,
              render: (r) => (
                <div>
                  <p className="text-text-secondary">
                    {formatDateTime(r.requestedAt)}
                  </p>
                  <RelativeTime iso={r.requestedAt} warnAfterMinutes={60} />
                </div>
              ),
            },
            {
              key: 'action',
              header: bankChangeLabels.colAction,
              render: (r) => (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    openReview(r)
                  }}
                >
                  {bankChangeLabels.reviewCta}
                </Button>
              ),
            },
          ]}
        />
      )}

    </div>
  )
}
