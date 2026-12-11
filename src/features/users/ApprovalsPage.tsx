import {
  BankAccountStatusBadge,
  DataTable,
  FilterBar,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  RelativeTime,
  SearchInput,
  Select,
  TableSkeleton,
  UserStatusBadge,
} from '@/design-system'
import { RegistrationReviewPanel } from '@/features/users/registration/RegistrationReviewPanel'
import { approvalsApi, getBankDisplayName } from '@/shared/api/users'
import { formatAccountNumber, formatDateTime, formatPhone } from '@/shared/lib/utils'
import type { UserApprovalListItem } from '@/shared/types/user'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

const PAGE_SIZE = 20
const OVERDUE_MINUTES = 60

type WaitFilter = 'ALL' | 'OVERDUE'
type BankFilter = 'ALL' | 'HAS_BANK' | 'NO_BANK'

const LIST_DEFAULTS = { q: '', wait: 'ALL', bank: 'ALL', review: '' }

export function ApprovalsPage() {
  const list = useListParams(LIST_DEFAULTS)
  const page = list.page
  const q = list.values.q
  const waitFilter = list.values.wait as WaitFilter
  const bankFilter = list.values.bank as BankFilter

  const { data, isLoading, isError, error, refetch, isPlaceholderData } =
    useQuery({
      queryKey: ['approvals', page],
      queryFn: () => approvalsApi.listPending(page, PAGE_SIZE),
      placeholderData: keepPreviousData,
    })

  const rawRows = useMemo(() => data?.items ?? [], [data?.items])


  const rows = useMemo(
    () =>
      rawRows.filter((row) => {
        const query = q.trim().toLowerCase()
        if (query) {
          const match =
            row.name.toLowerCase().includes(query) ||
            row.loginId.toLowerCase().includes(query) ||
            (row.nickname?.toLowerCase().includes(query) ?? false) ||
            row.phoneE164.includes(query)
          if (!match) return false
        }

        const overdue = isOverdue(row)
        const noBank = !row.bankAccount

        if (waitFilter === 'OVERDUE' && !overdue) return false
        if (bankFilter === 'HAS_BANK' && noBank) return false
        if (bankFilter === 'NO_BANK' && !noBank) return false

        return true
      }),
    [rawRows, q, waitFilter, bankFilter],
  )

  const total = data?.pagination.totalItems ?? 0

  const selection = useListSelection({
    rows,
    rowKey: (r) => r.id,
    selected: list.values.review,
    onChange: (key) => list.set({ review: key }, { keepPage: true }),
  })
  const reviewUserId = selection.selected

  return (
    <ListDetailLayout
      panel={
        reviewUserId ? (
          <RegistrationReviewPanel
            userId={reviewUserId}
            onClose={selection.close}
            onCompleted={selection.openNext}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader title="가입 승인" />
        <FilterBar onReset={() => list.set({ q: '', wait: 'ALL', bank: 'ALL' })}>
          <SearchInput
            placeholder="이름, 로그인 ID, 전화"
            value={q}
            onSearch={(next) => list.set({ q: next })}
          />
          <Select
            value={waitFilter}
            onChange={(e) => list.set({ wait: e.target.value })}
          >
            <option value="ALL">대기 시간 전체</option>
            <option value="OVERDUE">1시간 초과</option>
          </Select>
          <Select
            value={bankFilter}
            onChange={(e) => list.set({ bank: e.target.value })}
          >
            <option value="ALL">계좌 전체</option>
            <option value="HAS_BANK">계좌 있음</option>
            <option value="NO_BANK">계좌 없음</option>
          </Select>
        </FilterBar>


        {isLoading ? (
          <TableSkeleton />
        ) : isError ? (
          <ListError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable<UserApprovalListItem>
              rows={rows}
              stale={isPlaceholderData}
              rowKey={(r) => r.id}
              onRowClick={(r) => selection.open(r.id)}
              selectedKey={reviewUserId}
              keyboardNav
              empty={
                <p className="px-4 py-10 text-center text-sm text-text-secondary">
                  승인 대기 건이 없어요.
                </p>
              }
              columns={[
                {
                  key: 'applicant',
                  header: '신청자',
                  render: (r) => (
                    <div>
                      <p className="font-medium text-text">{r.name}</p>
                      <p className="text-sm text-text-tertiary">{r.loginId}</p>
                    </div>
                  ),
                },
                {
                  key: 'phone',
                  header: '휴대전화',
                  render: (r) => formatPhone(r.phoneE164),
                },
                {
                  key: 'userStatus',
                  header: '사용자 상태',
                  render: (r) => <UserStatusBadge status={r.status} />,
                },
                {
                  key: 'bankStatus',
                  header: '계좌 상태',
                  render: (r) =>
                    r.bankAccount ? (
                      <BankAccountStatusBadge status={r.bankAccount.status} />
                    ) : (
                      <span className="text-sm text-text-tertiary">—</span>
                    ),
                },
                {
                  key: 'bank',
                  header: '은행/계좌',
                  render: (r) =>
                    r.bankAccount ? (
                      <div>
                        <p>{getBankDisplayName(r.bankAccount.bankCode)}</p>
                        <p className="text-sm text-text-tertiary">
                          {formatAccountNumber(r.bankAccount)}
                        </p>
                      </div>
                    ) : r.bankRejection ? (
                      // 계좌만 반려된 건 — 사용자가 새 계좌를 내야 다시 심사할 수 있다
                      <div>
                        <p className="text-sm text-warning">
                          계좌 반려 · 재제출 대기
                        </p>
                        {r.bankRejection.rejectionReason ? (
                          <p className="text-sm text-text-tertiary">
                            {r.bankRejection.rejectionReason}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-sm text-warning">계좌 미비</span>
                    ),
                },
                {
                  key: 'submitted',
                  header: '신청 시각',
                  render: (r) => (
                    <span className="text-text-secondary">
                      {formatDateTime(r.registrationSubmittedAt)}
                    </span>
                  ),
                },
                {
                  key: 'wait',
                  header: '대기 시간',
                  render: (r) => (
                    <RelativeTime
                      iso={r.registrationSubmittedAt}
                      warnAfterMinutes={OVERDUE_MINUTES}
                    />
                  ),
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={total}
              onPageChange={list.setPage}
            />
          </>
        )}

      </div>
    </ListDetailLayout>
  )
}

function isOverdue(row: UserApprovalListItem): boolean {
  const minutes = Math.floor(
    (Date.now() - new Date(row.registrationSubmittedAt).getTime()) / 60_000,
  )
  return minutes >= OVERDUE_MINUTES
}

