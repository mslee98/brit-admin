import { Badge, EmptyState, UserStatusBadge } from '@/design-system'
import { customersApi, opsApi } from '@/shared/api/mock'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

type Props = {
  customerId: string
}

export function CustomerDrawer({ customerId }: Props) {
  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', customerId],
    queryFn: () => customersApi.get(customerId),
  })

  const { data: tags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: () => opsApi.listTags(),
  })

  if (isLoading) {
    return <p className="p-4 text-sm text-text-secondary">불러오는 중…</p>
  }

  if (!customer) {
    return <EmptyState title="고객을 찾을 수 없습니다" />
  }

  const customerTags = tags.filter((t) => customer.tagIds.includes(t.id))

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <div className="border-b border-border px-4 py-3">
        <p className="text-xs font-medium text-text-tertiary">고객 정보</p>
        <h3 className="mt-1 text-base font-semibold text-text">{customer.name}</h3>
        <p className="text-sm text-text-secondary">@{customer.nickname}</p>
      </div>

      <dl className="space-y-3 px-4 py-4 text-sm">
        <Field label="로그인 ID" value={customer.loginId} />
        <Field label="전화번호" value={maskPhone(customer.phoneE164)} />
        <div>
          <dt className="text-xs text-text-tertiary">상태</dt>
          <dd className="mt-1">
            <UserStatusBadge status={customer.status} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-tertiary">역할</dt>
          <dd className="mt-1 flex flex-wrap gap-1">
            {customer.roles.map((r) => (
              <Badge key={r}>{r}</Badge>
            ))}
          </dd>
        </div>
        <Field
          label="최근 로그인"
          value={formatDateTime(customer.lastLoginAt)}
        />
        <div>
          <dt className="text-xs text-text-tertiary">태그</dt>
          <dd className="mt-1 flex flex-wrap gap-1">
            {customerTags.length === 0 ? (
              <span className="text-text-tertiary">없음</span>
            ) : (
              customerTags.map((t) => (
                <Badge key={t.id} tone={tagTone(t.color)}>
                  {t.name}
                </Badge>
              ))
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-tertiary">메모</dt>
          <dd className="mt-1 whitespace-pre-wrap text-text">
            {customer.memo || '—'}
          </dd>
        </div>
      </dl>

      <div className="mt-auto border-t border-border p-4">
        <Link
          to={`/customers/${customer.id}`}
          className="inline-flex w-full items-center justify-center rounded-ds-sm border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text hover:bg-bg"
        >
          고객 상세로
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

function tagTone(
  color: 'brand' | 'success' | 'warning' | 'danger' | 'secondary',
): 'brand' | 'success' | 'warning' | 'danger' | 'neutral' {
  if (color === 'secondary') return 'neutral'
  return color
}
