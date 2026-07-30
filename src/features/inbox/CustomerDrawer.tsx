import { EmptyState, UserStatusBadge } from '@/design-system'
import { usersApi } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

type Props = {
  customerId: string
}

export function CustomerDrawer({ customerId }: Props) {
  const { data: user, isLoading } = useQuery({
    queryKey: ['user', customerId],
    queryFn: () => usersApi.getDetail(customerId),
  })

  if (isLoading) {
    return <p className="p-4 text-sm text-text-secondary">불러오는 중…</p>
  }

  if (!user) {
    return <EmptyState title="사용자를 찾을 수 없습니다" />
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <div className="border-b border-border px-4 py-3">
        <p className="text-xs font-medium text-text-tertiary">사용자 정보</p>
        <h3 className="mt-1 text-base font-semibold text-text">{user.name}</h3>
        <p className="text-sm text-text-secondary">
          {user.nickname ? `@${user.nickname}` : user.loginId}
        </p>
      </div>

      <dl className="space-y-3 px-4 py-4 text-sm">
        <Field label="로그인 ID" value={user.loginId} />
        <Field label="전화번호" value={maskPhone(user.phoneE164)} />
        <div>
          <dt className="text-xs text-text-tertiary">상태</dt>
          <dd className="mt-1">
            <UserStatusBadge status={user.status} />
          </dd>
        </div>
        <Field
          label="최근 로그인"
          value={formatDateTime(user.lastLoginAt)}
        />
      </dl>

      <div className="mt-auto border-t border-border p-4">
        <Link
          to={`/users/${user.id}`}
          className="inline-flex w-full items-center justify-center rounded-ds-sm border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text hover:bg-bg"
        >
          사용자 상세로
        </Link>
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-text-tertiary">{label}</dt>
      <dd className="mt-0.5 text-text">{value}</dd>
    </div>
  )
}
