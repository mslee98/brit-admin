import {
  DataTable,
  FilterBar,
  Input,
  LinkCell,
  PageHeader,
  Pagination,
  Select,
  UserStatusBadge,
} from '@/design-system'
import { usersApi } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type { AdminUserListItem, UserStatus } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type StatusFilter = UserStatus | 'ALL'

const PAGE_SIZE = 20

export function UsersPage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['users', q, status, page],
    queryFn: () => usersApi.search({ q, status, page, size: PAGE_SIZE }),
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="사용자"
        description="가입·상태·프로필을 조회하고 운영 조치를 수행합니다."
      />
      <FilterBar
        onReset={() => {
          setQ('')
          setStatus('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder="이름, 닉네임, 로그인 ID, 전화"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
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
          <option value="ALL">전체 상태</option>
          <option value="PENDING">승인대기</option>
          <option value="ACTIVE">활성</option>
          <option value="SUSPENDED">정지</option>
          <option value="REJECTED">반려</option>
          <option value="WITHDRAWN">탈퇴</option>
        </Select>
      </FilterBar>
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      ) : (
        <>
          <DataTable<AdminUserListItem>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/users/${r.id}`)}
            columns={[
              {
                key: 'name',
                header: '이름',
                render: (r) => (
                  <div>
                    <LinkCell
                      to={`/users/${r.id}`}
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
                key: 'status',
                header: '상태',
                render: (r) => <UserStatusBadge status={r.status} />,
              },
              {
                key: 'submitted',
                header: '가입 제출',
                render: (r) => (
                  <span className="text-text-secondary">
                    {formatDateTime(r.registrationSubmittedAt)}
                  </span>
                ),
              },
              {
                key: 'lastLogin',
                header: '최근 로그인',
                render: (r) => (
                  <span className="text-text-secondary">
                    {formatDateTime(r.lastLoginAt)}
                  </span>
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
    </div>
  )
}
