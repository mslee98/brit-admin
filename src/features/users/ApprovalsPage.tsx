import {
  DataTable,
  LinkCell,
  PageHeader,
  Pagination,
  RelativeTime,
  UserStatusBadge,
} from '@/design-system'
import { approvalsApi, getBankDisplayName } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type { UserApprovalListItem } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

export function ApprovalsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['approvals', page],
    queryFn: () => approvalsApi.listPending(page, PAGE_SIZE),
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="가입 승인"
        description={`승인 대기 ${total}건 · users + profile + bank를 한 업무로 검토합니다.`}
      />
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      ) : (
        <>
          <DataTable<UserApprovalListItem>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/users/approvals/${r.id}`)}
            empty={
              <p className="px-4 py-10 text-center text-sm text-text-secondary">
                승인 대기 건이 없습니다.
              </p>
            }
            columns={[
              {
                key: 'submitted',
                header: '신청 시각',
                render: (r) => formatDateTime(r.registrationSubmittedAt),
              },
              {
                key: 'name',
                header: '이름',
                render: (r) => (
                  <div>
                    <LinkCell
                      to={`/users/approvals/${r.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {r.name}
                    </LinkCell>
                    <p className="text-caption text-text-tertiary">
                      {r.nickname ? `@${r.nickname}` : '—'}
                    </p>
                  </div>
                ),
              },
              {
                key: 'loginId',
                header: '로그인 ID',
                render: (r) => r.loginId,
              },
              {
                key: 'phone',
                header: '휴대전화',
                render: (r) => maskPhone(r.phoneE164),
              },
              {
                key: 'bank',
                header: '은행',
                render: (r) =>
                  r.bankAccount
                    ? getBankDisplayName(r.bankAccount.bankCode)
                    : '—',
              },
              {
                key: 'wait',
                header: '대기 시간',
                render: (r) => (
                  <RelativeTime
                    iso={r.registrationSubmittedAt}
                    warnAfterMinutes={60}
                  />
                ),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) => <UserStatusBadge status={r.status} />,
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
