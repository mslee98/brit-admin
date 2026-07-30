import {
  Badge,
  Button,
  ConversationStatusBadge,
  DataTable,
  EmptyState,
  PageHeader,
  Surface,
  Textarea,
  UserStatusBadge,
} from '@/design-system'
import { customersApi, inboxApi, opsApi } from '@/shared/api/mock'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type { Conversation } from '@/shared/types/chat'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

export function CustomerDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customersApi.get(id),
    enabled: Boolean(id),
  })

  const { data: history = [] } = useQuery({
    queryKey: ['customer-conversations', id],
    queryFn: () => inboxApi.listByCustomer(id),
    enabled: Boolean(id),
  })

  const { data: tags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: () => opsApi.listTags(),
  })

  const [memo, setMemo] = useState('')

  useEffect(() => {
    if (customer) setMemo(customer.memo)
  }, [customer])

  const saveMemo = useMutation({
    mutationFn: () => customersApi.updateMemo(id, memo),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['customer', id] })
      await queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중…
      </p>
    )
  }

  if (!customer) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title="고객을 찾을 수 없습니다"
          actionLabel="목록으로"
          onAction={() => navigate('/customers')}
        />
      </div>
    )
  }

  const customerTags = tags.filter((t) => customer.tagIds.includes(t.id))

  return (
    <div className="p-[var(--space-page)]">
      <div className="mb-4">
        <Link to="/customers" className="text-sm text-brand hover:underline">
          ← 고객 목록
        </Link>
      </div>
      <PageHeader
        title={customer.name}
        description={`@${customer.nickname} · ${customer.loginId}`}
        actions={<UserStatusBadge status={customer.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Surface>
          <h2 className="text-section font-semibold text-text">프로필</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="전화번호" value={maskPhone(customer.phoneE164)} />
            <Row label="가입일" value={formatDateTime(customer.createdAt)} />
            <Row
              label="최근 로그인"
              value={formatDateTime(customer.lastLoginAt)}
            />
            <div>
              <dt className="text-caption text-text-tertiary">역할</dt>
              <dd className="mt-1 flex flex-wrap gap-1">
                {customer.roles.map((r) => (
                  <Badge key={r}>{r}</Badge>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-text-tertiary">태그</dt>
              <dd className="mt-1 flex flex-wrap gap-1">
                {customerTags.length === 0 ? (
                  <span className="text-text-tertiary">없음</span>
                ) : (
                  customerTags.map((t) => <Badge key={t.id}>{t.name}</Badge>)
                )}
              </dd>
            </div>
          </dl>
        </Surface>

        <Surface>
          <h2 className="text-section font-semibold text-text">운영 메모</h2>
          <Textarea
            className="mt-3"
            rows={6}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
          <div className="mt-3 flex justify-end">
            <Button
              size="sm"
              disabled={saveMemo.isPending || memo === customer.memo}
              onClick={() => saveMemo.mutate()}
            >
              저장
            </Button>
          </div>
        </Surface>
      </div>

      <section className="mt-5">
        <h2 className="mb-3 text-section font-semibold text-text">상담 이력</h2>
        <DataTable<Conversation>
          rows={history}
          rowKey={(r) => r.id}
          empty={<EmptyState title="상담 이력이 없습니다" />}
          columns={[
            {
              key: 'subject',
              header: '제목',
              render: (r) => (
                <Link
                  to={`/inbox?id=${r.id}`}
                  className="font-medium text-brand hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {r.subject}
                </Link>
              ),
            },
            {
              key: 'status',
              header: '상태',
              render: (r) => <ConversationStatusBadge status={r.status} />,
            },
            {
              key: 'lastMessageAt',
              header: '최근 메시지',
              render: (r) => formatDateTime(r.lastMessageAt),
            },
          ]}
        />
      </section>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-caption text-text-tertiary">{label}</dt>
      <dd className="mt-0.5 text-text-body">{value}</dd>
    </div>
  )
}
