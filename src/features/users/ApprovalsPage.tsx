import {
  BankAccountStatusBadge,
  Button,
  DataNotice,
  DataTable,
  FilterBar,
  Input,
  PageHeader,
  Pagination,
  RelativeTime,
  Select,
  SummaryMetricCard,
  UserStatusBadge,
} from '@/design-system'
import { RegistrationReviewDrawer } from '@/features/users/RegistrationReviewDrawer'
import { approvalsApi, getBankDisplayName } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type { UserApprovalListItem } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

const PAGE_SIZE = 20
const OVERDUE_MINUTES = 60

type WaitFilter = 'ALL' | 'OVERDUE'
type BankFilter = 'ALL' | 'HAS_BANK' | 'NO_BANK'
type SummaryFilter = 'ALL' | 'OVERDUE' | 'NO_BANK'

export function ApprovalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [waitFilter, setWaitFilter] = useState<WaitFilter>('ALL')
  const [bankFilter, setBankFilter] = useState<BankFilter>('ALL')
  const [summaryFilter, setSummaryFilter] = useState<SummaryFilter>('ALL')
  const [reviewUserId, setReviewUserId] = useState<string | null>(
    searchParams.get('review'),
  )

  useEffect(() => {
    setReviewUserId(searchParams.get('review'))
  }, [searchParams])

  function openReview(userId: string) {
    setReviewUserId(userId)
    setSearchParams({ review: userId }, { replace: true })
  }

  function closeReview() {
    setReviewUserId(null)
    setSearchParams({}, { replace: true })
  }

  const { data, isLoading } = useQuery({
    queryKey: ['approvals', page],
    queryFn: () => approvalsApi.listPending(page, PAGE_SIZE),
  })

  const rawRows = useMemo(() => data?.items ?? [], [data?.items])

  const counts = useMemo(() => {
    const totalCount = rawRows.length
    const overdueCount = rawRows.filter((r) => isOverdue(r)).length
    const noBankCount = rawRows.filter((r) => !r.bankAccount).length
    return { totalCount, overdueCount, noBankCount }
  }, [rawRows])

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

        if (summaryFilter === 'OVERDUE' && !overdue) return false
        if (summaryFilter === 'NO_BANK' && !noBank) return false

        if (waitFilter === 'OVERDUE' && !overdue) return false
        if (bankFilter === 'HAS_BANK' && noBank) return false
        if (bankFilter === 'NO_BANK' && !noBank) return false

        return true
      }),
    [rawRows, q, waitFilter, bankFilter, summaryFilter],
  )

  const total = data?.pagination.totalItems ?? 0
  const chips = getActiveFilterChips({ q, waitFilter, bankFilter, summaryFilter })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="가입 승인"
        description="가입·신원·계좌 신청을 검토하고 승인/반려합니다."
      />
      <DataNotice>
        요약 숫자는 <strong className="font-medium text-text">현재 페이지</strong> 기준입니다.
      </DataNotice>

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <SummaryMetricCard
          label="승인 대기 전체"
          value={counts.totalCount}
          hint="현재 페이지"
          selected={summaryFilter === 'ALL'}
          onClick={() => {
            setSummaryFilter('ALL')
            setWaitFilter('ALL')
            setBankFilter('ALL')
          }}
        />
        <SummaryMetricCard
          label="1시간 초과 대기"
          value={counts.overdueCount}
          hint="현재 페이지"
          selected={summaryFilter === 'OVERDUE'}
          onClick={() => {
            setSummaryFilter('OVERDUE')
            setWaitFilter('OVERDUE')
          }}
        />
        <SummaryMetricCard
          label="계좌 정보 미비"
          value={counts.noBankCount}
          hint="현재 페이지"
          selected={summaryFilter === 'NO_BANK'}
          onClick={() => {
            setSummaryFilter('NO_BANK')
            setBankFilter('NO_BANK')
          }}
        />
      </div>

      <FilterBar
        onReset={() => {
          setQ('')
          setWaitFilter('ALL')
          setBankFilter('ALL')
          setSummaryFilter('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder="이름, 로그인 ID, 전화"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
          className="max-w-xs"
        />
        <Select
          value={waitFilter}
          onChange={(e) => {
            const next = e.target.value as WaitFilter
            setWaitFilter(next)
            setSummaryFilter(next === 'OVERDUE' ? 'OVERDUE' : 'ALL')
            setPage(1)
          }}
        >
          <option value="ALL">대기 시간 전체</option>
          <option value="OVERDUE">1시간 초과</option>
        </Select>
        <Select
          value={bankFilter}
          onChange={(e) => {
            const next = e.target.value as BankFilter
            setBankFilter(next)
            setSummaryFilter(next === 'NO_BANK' ? 'NO_BANK' : 'ALL')
            setPage(1)
          }}
        >
          <option value="ALL">계좌 전체</option>
          <option value="HAS_BANK">계좌 있음</option>
          <option value="NO_BANK">계좌 없음</option>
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
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      ) : (
        <>
          <DataTable<UserApprovalListItem>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => openReview(r.id)}
            empty={
              <p className="px-4 py-10 text-center text-sm text-text-secondary">
                승인 대기 건이 없습니다.
              </p>
            }
            columns={[
              {
                key: 'applicant',
                header: '신청자',
                render: (r) => (
                  <div>
                    <button
                      type="button"
                      className="font-medium text-brand hover:underline"
                      onClick={(e) => {
                        e.stopPropagation()
                        openReview(r.id)
                      }}
                    >
                      {r.name}
                    </button>
                    <p className="text-sm text-text-tertiary">{r.loginId}</p>
                  </div>
                ),
              },
              {
                key: 'phone',
                header: '휴대전화',
                render: (r) => maskPhone(r.phoneE164),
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
                        {r.bankAccount.accountNumberMasked}
                      </p>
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
              {
                key: 'more',
                header: '더보기',
                render: (r) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      openReview(r.id)
                    }}
                  >
                    심사 열기
                  </Button>
                ),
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

      <RegistrationReviewDrawer
        userId={reviewUserId}
        open={Boolean(reviewUserId)}
        onClose={closeReview}
      />
    </div>
  )
}

function isOverdue(row: UserApprovalListItem): boolean {
  const minutes = Math.floor(
    (Date.now() - new Date(row.registrationSubmittedAt).getTime()) / 60_000,
  )
  return minutes >= OVERDUE_MINUTES
}

function getActiveFilterChips({
  q,
  waitFilter,
  bankFilter,
  summaryFilter,
}: {
  q: string
  waitFilter: WaitFilter
  bankFilter: BankFilter
  summaryFilter: SummaryFilter
}) {
  const chips: string[] = []
  if (q.trim()) chips.push(`검색: ${q.trim()}`)
  if (waitFilter === 'OVERDUE' || summaryFilter === 'OVERDUE') {
    chips.push('대기: 1시간 초과')
  }
  if (bankFilter === 'HAS_BANK') chips.push('계좌: 있음')
  if (bankFilter === 'NO_BANK' || summaryFilter === 'NO_BANK') {
    chips.push('계좌: 없음')
  }
  return [...new Set(chips)]
}
