import {
  Button,
  DataNotice,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  PageHeader,
  RelativeTime,
  SummaryMetricCard,
} from '@/design-system'
import { BankAccountChangeDrawer } from '@/features/users/drawers/BankAccountChangeDrawer'
import { bankChangeLabels } from '@/features/users/lib/bankCopy'
import { usersApi } from '@/shared/api/users'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBankAccountSummary,
  BankAccountReviewListItem,
} from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

/** 대기 큐는 보통 작아서 한 화면에 모은 뒤 클라이언트 검색 */
const FETCH_SIZE = 100

type ReviewTarget = {
  userId: string
  pending: AdminBankAccountSummary
  active: AdminBankAccountSummary | null
}

function toPendingSummary(row: BankAccountReviewListItem): AdminBankAccountSummary {
  return {
    id: row.bankAccountId,
    bankCode: row.bankCode,
    bankName: row.bankName,
    accountNumberMasked: row.accountNumberMasked,
    status: 'PENDING_APPROVAL',
    holderName: row.holderName,
    requestedAt: row.requestedAt,
    replacesBankAccountId: row.replacesBankAccountId,
  }
}

function accountLine(account: AdminBankAccountSummary | null | undefined): string {
  if (!account) return '—'
  const bank = account.bankName ?? account.bankCode
  return `${bank} · ${account.accountNumberMasked}`
}

export function BankChangesPage() {
  const [q, setQ] = useState('')
  const [review, setReview] = useState<ReviewTarget | null>(null)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['bank-account-reviews', 1, FETCH_SIZE],
    queryFn: () => usersApi.listBankAccountReviews(1, FETCH_SIZE),
  })

  const rawRows = useMemo(() => data?.items ?? [], [data?.items])
  const apiTotal = data?.pagination.totalItems ?? 0
  const truncated = apiTotal > FETCH_SIZE

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return rawRows
    return rawRows.filter((row) => {
      return (
        row.name.toLowerCase().includes(query) ||
        row.loginId.toLowerCase().includes(query) ||
        (row.nickname?.toLowerCase().includes(query) ?? false) ||
        row.accountNumberMasked.toLowerCase().includes(query) ||
        (row.bankName?.toLowerCase().includes(query) ?? false) ||
        row.bankCode.toLowerCase().includes(query)
      )
    })
  }, [rawRows, q])

  const hasSearch = q.trim().length > 0
  const metricValue = hasSearch ? rows.length : apiTotal

  function openReview(row: BankAccountReviewListItem) {
    setReview({
      userId: row.userId,
      pending: toPendingSummary(row),
      active: row.activeBankAccount,
    })
  }

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={bankChangeLabels.pageTitle}
        description={bankChangeLabels.pageDescription}
      />

      {truncated ? (
        <DataNotice>
          대기 {apiTotal.toLocaleString('ko-KR')}건 중 앞 {FETCH_SIZE}건만
          불러왔어요. 검색은 불러온 범위 안에서만 적용돼요.
        </DataNotice>
      ) : null}

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <SummaryMetricCard
          label={bankChangeLabels.metricPending}
          value={metricValue}
          hint={hasSearch ? '검색 결과' : '전체 대기'}
        />
      </div>

      <FilterBar
        onReset={() => {
          setQ('')
        }}
      >
        <Input
          placeholder={bankChangeLabels.filterPlaceholder}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
        />
      </FilterBar>

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <DataTable<BankAccountReviewListItem>
          rows={rows}
          rowKey={(r) => r.bankAccountId}
          onRowClick={(r) => openReview(r)}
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
                    {r.accountNumberMasked}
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

      {review ? (
        <BankAccountChangeDrawer
          open
          userId={review.userId}
          pendingAccount={review.pending}
          activeAccount={review.active}
          onClose={() => setReview(null)}
          onDone={async () => {
            await refetch()
          }}
        />
      ) : null}
    </div>
  )
}
