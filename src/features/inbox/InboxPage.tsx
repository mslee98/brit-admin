import {
  Badge,
  ConversationStatusBadge,
  EmptyState,
  FilterBar,
  Input,
  Select,
} from '@/design-system'
import { ChatPane } from '@/features/inbox/ChatPane'
import { CustomerDrawer } from '@/features/inbox/CustomerDrawer'
import { MOCK_SESSION } from '@/mocks/data'
import { inboxApi } from '@/shared/api/mock'
import { cn, formatTime } from '@/shared/lib/utils'
import type { Conversation } from '@/shared/types/chat'
import { useQuery } from '@tanstack/react-query'
import { Inbox as InboxIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

type StatusFilter = Conversation['status'] | 'ALL'

export function InboxPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('id')

  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [mineOnly, setMineOnly] = useState(false)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [q, setQ] = useState('')

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['conversations', status, mineOnly, unreadOnly],
    queryFn: () =>
      inboxApi.listConversations({
        status,
        mineOnly,
        unreadOnly,
        assigneeId: MOCK_SESSION.id,
      }),
  })

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return conversations
    return conversations.filter(
      (c) =>
        c.subject.toLowerCase().includes(query) ||
        c.lastMessagePreview.toLowerCase().includes(query),
    )
  }, [conversations, q])

  useEffect(() => {
    if (!selectedId && filtered.length > 0) {
      setSearchParams({ id: filtered[0].id }, { replace: true })
    }
  }, [filtered, selectedId, setSearchParams])

  const selected = filtered.find((c) => c.id === selectedId) ?? null

  return (
    <div className="flex h-full min-h-0">
      <section className="flex w-[300px] shrink-0 flex-col border-r border-border bg-surface">
        <FilterBar>
          <Input
            placeholder="상담 검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-w-0 flex-1"
          />
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
          >
            <option value="ALL">전체</option>
            <option value="open">진행</option>
            <option value="pending">대기</option>
            <option value="done">완료</option>
          </Select>
        </FilterBar>
        <div className="flex gap-2 border-b border-border px-3 py-2">
          <FilterChip
            active={mineOnly}
            onClick={() => setMineOnly((v) => !v)}
            label="내 상담"
          />
          <FilterChip
            active={unreadOnly}
            onClick={() => setUnreadOnly((v) => !v)}
            label="미읽음"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <p className="p-4 text-sm text-text-secondary">불러오는 중…</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="상담이 없습니다"
              description="필터를 바꾸거나 새 문의를 기다려 주세요."
              icon={<InboxIcon size={28} strokeWidth={1.5} />}
            />
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSearchParams({ id: c.id })}
                className={cn(
                  'w-full border-b border-border px-3.5 py-3 text-left transition-colors',
                  selectedId === c.id ? 'bg-brand-soft' : 'hover:bg-bg',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-sm font-medium text-text">
                    {c.subject}
                  </p>
                  <span className="shrink-0 text-xs text-text-tertiary">
                    {formatTime(c.lastMessageAt)}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-text-secondary">
                  {c.lastMessagePreview}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <ConversationStatusBadge status={c.status} />
                  {c.unreadCount > 0 ? (
                    <Badge tone="danger">{c.unreadCount}</Badge>
                  ) : null}
                </div>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="flex min-w-0 flex-1 flex-col bg-surface">
        {selected ? (
          <ChatPane conversation={selected} />
        ) : (
          <EmptyState
            title="상담을 선택하세요"
            description="왼쪽 목록에서 처리할 문의를 고르면 대화가 표시됩니다."
            icon={<InboxIcon size={28} strokeWidth={1.5} />}
          />
        )}
      </section>

      <section className="hidden w-[300px] shrink-0 border-l border-border bg-surface xl:flex xl:flex-col">
        {selected ? (
          <CustomerDrawer customerId={selected.customerId} />
        ) : (
          <EmptyState title="고객 정보" description="상담을 선택하면 표시됩니다." />
        )}
      </section>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-ds-sm px-2.5 py-1 text-xs font-medium transition-colors',
        active
          ? 'bg-brand text-white'
          : 'bg-bg text-text-secondary hover:text-text',
      )}
    >
      {label}
    </button>
  )
}
