import { Button, EmptyState, Textarea } from '@/design-system'
import {
  clearWorkbenchDraft,
  loadWorkbenchDraft,
  saveWorkbenchDraft,
} from '@/features/workbench/draftStorage'
import { supportApi } from '@/shared/api/support'
import { formatApiError } from '@/shared/api/types'
import { cn, formatDateTime } from '@/shared/lib/utils'
import type { AdminSupportMessage } from '@/shared/types/support'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

type ComposerMode = 'public' | 'internal'

type Props = {
  conversationId: string
  sessionUserId: string | null
  canWrite: boolean
  unassigned?: boolean
  ensureAssigned?: () => Promise<unknown>
}

export function InquiryChatPane({
  conversationId,
  sessionUserId,
  canWrite,
  unassigned = false,
  ensureAssigned,
}: Props) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState(() =>
    loadWorkbenchDraft('inquiry', conversationId),
  )
  const [mode, setMode] = useState<ComposerMode>('public')
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setDraft(loadWorkbenchDraft('inquiry', conversationId))
  }, [conversationId])

  useEffect(() => {
    saveWorkbenchDraft('inquiry', conversationId, draft)
  }, [conversationId, draft])

  const {
    data,
    isLoading,
    isError,
    error: queryError,
  } = useQuery({
    queryKey: ['support-messages', conversationId],
    queryFn: () =>
      supportApi.listMessages(conversationId, { page: 1, size: 100 }),
    refetchInterval: 5_000,
  })

  const messages = data?.items ?? []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, conversationId])

  const send = useMutation({
    mutationFn: async (input: {
      body: string
      isInternal: boolean
    }) => {
      if (!input.isInternal && unassigned && ensureAssigned) {
        try {
          await ensureAssigned()
        } catch {
          // 이미 배정됐거나 레이스
        }
      }
      return supportApi.sendMessage(conversationId, {
        body: input.body,
        isInternal: input.isInternal,
      })
    },
    onSuccess: async () => {
      setDraft('')
      clearWorkbenchDraft('inquiry', conversationId)
      setError('')
      await queryClient.invalidateQueries({
        queryKey: ['support-messages', conversationId],
      })
      await queryClient.invalidateQueries({
        queryKey: ['support', conversationId],
      })
      await queryClient.invalidateQueries({ queryKey: ['work-queue'] })
    },
    onError: (e) => setError(formatApiError(e)),
  })

  function handleSend() {
    const body = draft.trim()
    if (!body || send.isPending) return
    send.mutate({ body, isInternal: mode === 'internal' })
  }

  const isInternal = mode === 'internal'

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : isError ? (
          <EmptyState
            title="메시지를 불러오지 못했어요"
            description={formatApiError(queryError)}
          />
        ) : messages.length === 0 ? (
          <EmptyState
            title="아직 메시지가 없어요"
            description="고객 안내나 내부 메모를 남겨 주세요."
          />
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              sessionUserId={sessionUserId}
            />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {canWrite ? (
        <div className={cn('border-t border-border p-4', isInternal && 'bg-bg')}>
          <div className="mb-3 flex gap-1 border-b border-border">
            <ModeTab
              active={!isInternal}
              onClick={() => setMode('public')}
              label="고객 메시지"
            />
            <ModeTab
              active={isInternal}
              onClick={() => setMode('internal')}
              label="내부 메모"
            />
          </div>
          {isInternal ? (
            <p className="mb-2 text-sm text-text-tertiary">
              고객에게 공개되지 않는 내부 메모입니다.
            </p>
          ) : null}
          <Textarea
            rows={3}
            placeholder={
              isInternal
                ? '내부 메모를 입력하세요…'
                : '메시지를 입력하세요… (Ctrl/⌘ + Enter)'
            }
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                handleSend()
              }
            }}
          />
          <div className="mt-2 flex justify-end">
            <Button
              size="sm"
              disabled={!draft.trim() || send.isPending}
              onClick={handleSend}
            >
              보내기
            </Button>
          </div>
          {error ? (
            <p className="mt-2 text-sm text-danger">{error}</p>
          ) : null}
        </div>
      ) : (
        <p className="shrink-0 border-t border-border px-5 py-3 text-sm text-text-secondary">
          종료된 상담입니다. 메시지는 읽기만 가능해요.
        </p>
      )}
    </div>
  )
}

function ModeTab({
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
        '-mb-px border-b-2 px-3 py-2 text-sm font-medium',
        active
          ? 'border-primary text-text'
          : 'border-transparent text-text-secondary hover:text-text',
      )}
    >
      {label}
    </button>
  )
}

function MessageBubble({
  message,
  sessionUserId,
}: {
  message: AdminSupportMessage
  sessionUserId: string | null
}) {
  const isMine =
    message.authorType === 'ADMIN' &&
    sessionUserId != null &&
    message.authorId === sessionUserId
  const isSystem = message.authorType === 'SYSTEM'
  const isUser = message.authorType === 'USER'

  let label = '상담원'
  if (isSystem) label = '안내'
  else if (isUser) label = '고객'
  else if (isMine) label = '나'
  if (message.isInternal) label = `${label} · 내부`

  return (
    <div
      className={cn(
        'max-w-[85%] rounded-ds border px-3 py-2',
        message.isInternal
          ? 'border-dashed border-border bg-bg'
          : isUser
            ? 'border-border bg-surface'
            : isSystem
              ? 'mx-auto border-transparent bg-transparent text-center'
              : 'ml-auto border-transparent bg-brand-soft',
      )}
    >
      <div
        className={cn(
          'mb-1 flex items-center gap-2 text-xs text-text-tertiary',
          isSystem && 'justify-center',
        )}
      >
        <span>{label}</span>
        <span>{formatDateTime(message.createdAt)}</span>
      </div>
      <p
        className={cn(
          'whitespace-pre-wrap text-sm',
          isSystem ? 'text-text-secondary' : 'text-text',
        )}
      >
        {message.body}
      </p>
    </div>
  )
}
