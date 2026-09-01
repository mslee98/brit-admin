import {
  Button,
  ConversationStatusBadge,
  EmptyState,
  Select,
  Textarea,
} from '@/design-system'
import { inboxApi, opsApi } from '@/shared/api/mock'
import { cn, formatDateTime } from '@/shared/lib/utils'
import type { Conversation } from '@/shared/types/chat'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

type Props = {
  conversation: Conversation
}

export function ChatPane({ conversation }: Props) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', conversation.id],
    queryFn: () => inboxApi.listMessages(conversation.id),
  })

  const { data: macros = [] } = useQuery({
    queryKey: ['macros'],
    queryFn: () => opsApi.listMacros(),
  })

  useEffect(() => {
    void inboxApi.markRead(conversation.id).then(() => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] })
    })
  }, [conversation.id, queryClient])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, conversation.id])

  const send = useMutation({
    mutationFn: (body: string) => inboxApi.sendMessage(conversation.id, body),
    onSuccess: async () => {
      setDraft('')
      await queryClient.invalidateQueries({
        queryKey: ['messages', conversation.id],
      })
      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })

  function handleSend() {
    const body = draft.trim()
    if (!body || send.isPending) return
    send.mutate(body)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-text">
            {conversation.subject}
          </h2>
          <p className="text-sm text-text-tertiary">
            최근 {formatDateTime(conversation.lastMessageAt)}
          </p>
        </div>
        <ConversationStatusBadge status={conversation.status} />
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {messages.length === 0 ? (
          <EmptyState title="메시지가 없습니다" />
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                'flex',
                m.sender === 'agent' ? 'justify-end' : 'justify-start',
              )}
            >
              <div
                className={cn(
                  'max-w-[75%] rounded-ds-sm px-3.5 py-2.5',
                  m.sender === 'agent'
                    ? 'bg-brand text-white'
                    : m.sender === 'system'
                      ? 'bg-bg text-text-secondary'
                      : 'bg-bg text-text',
                )}
              >
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {m.body}
                </p>
                <p
                  className={cn(
                    'mt-1 text-[11px]',
                    m.sender === 'agent'
                      ? 'text-white/70'
                      : 'text-text-tertiary',
                  )}
                >
                  {formatDateTime(m.createdAt)}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border p-4">
        <div className="mb-2 flex items-center gap-2">
          <Select
            className="min-w-[160px]"
            defaultValue=""
            onChange={(e) => {
              const macro = macros.find((m) => m.id === e.target.value)
              if (macro) setDraft((prev) => (prev ? `${prev}\n${macro.body}` : macro.body))
              e.target.value = ''
            }}
          >
            <option value="" disabled>
              매크로 삽입
            </option>
            {macros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </Select>
        </div>
        <Textarea
          rows={3}
          placeholder="답변을 입력하세요"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              handleSend()
            }
          }}
        />
        <div className="mt-2 flex items-center justify-between">
          <p className="text-sm text-text-tertiary">Ctrl/⌘ + Enter 전송</p>
          <Button
            size="sm"
            disabled={!draft.trim() || send.isPending}
            onClick={handleSend}
          >
            전송
          </Button>
        </div>
      </div>
    </div>
  )
}
