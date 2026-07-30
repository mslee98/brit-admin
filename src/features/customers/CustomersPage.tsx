import {
  Badge,
  DataTable,
  Input,
  PageHeader,
  Select,
  Surface,
  UserStatusBadge,
} from '@/design-system'
import { customersApi } from '@/shared/api/mock'
import { formatDateTime } from '@/shared/lib/utils'
import type { Customer, UserStatus } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type StatusFilter = UserStatus | 'ALL'

export function CustomersPage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['customers', q, status],
    queryFn: () => customersApi.list({ q, status }),
  })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="고객"
        description="brit-api 사용자 스키마에 맞춘 고객·사용자 목록입니다."
      />
      <Surface className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="이름, 닉네임, 로그인 ID"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="max-w-xs"
          />
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
          >
            <option value="ALL">전체 상태</option>
            <option value="ACTIVE">활성</option>
            <option value="PENDING">대기</option>
            <option value="SUSPENDED">정지</option>
            <option value="WITHDRAWN">탈퇴</option>
          </Select>
        </div>
      </Surface>
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      ) : (
        <DataTable<Customer>
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => navigate(`/customers/${r.id}`)}
          columns={[
            {
              key: 'name',
              header: '이름',
              render: (r) => (
                <div>
                  <p className="font-medium text-text">{r.name}</p>
                  <p className="text-caption text-text-tertiary">@{r.nickname}</p>
                </div>
              ),
            },
            {
              key: 'loginId',
              header: '로그인 ID',
              render: (r) => r.loginId,
            },
            {
              key: 'status',
              header: '상태',
              render: (r) => <UserStatusBadge status={r.status} />,
            },
            {
              key: 'roles',
              header: '역할',
              render: (r) => (
                <div className="flex flex-wrap gap-1">
                  {r.roles.map((role) => (
                    <Badge key={role}>{role}</Badge>
                  ))}
                </div>
              ),
            },
            {
              key: 'lastLoginAt',
              header: '최근 로그인',
              render: (r) => (
                <span className="text-text-secondary">
                  {formatDateTime(r.lastLoginAt)}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  )
}
