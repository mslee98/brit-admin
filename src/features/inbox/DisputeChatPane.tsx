import { Button, EmptyState, Textarea } from '@/design-system'
import { EvidenceLightbox } from '@/features/inbox/DisputeEvidence'
import { disputesApi } from '@/shared/api/disputes'
import {
  evidenceSrc,
  isFileDrag,
  pickEvidenceFiles,
  pickEvidenceFilesFromClipboard,
} from '@/features/inbox/evidence'
import {
  clearWorkbenchDraft,
  loadWorkbenchDraft,
  saveWorkbenchDraft,
} from '@/features/workbench/draftStorage'
import { formatApiError } from '@/shared/api/types'
import { cn, formatDateTime } from '@/shared/lib/utils'
import {
  DISPUTE_WS_EVENTS,
  getAdminDisputeSocket,
  type DisputeMessageCreatedPayload,
} from '@/shared/realtime/disputeSocket'
import type { AdminDisputeMessage } from '@/shared/types/disputes'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Paperclip } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'

type ComposerMode = 'public' | 'internal'

type SendInput = {
  body: string
  isInternal: boolean
  clearDraft: boolean
}

type Props = {
  disputeId: string
  sessionUserId: string | null
  canWrite: boolean
  /** 미배정 공개 메시지 전에 배정. 내부 메모는 호출하지 않음. */
  unassigned?: boolean
  ensureAssigned?: () => Promise<unknown>
}

export function DisputeChatPane({
  disputeId,
  sessionUserId,
  canWrite,
  unassigned = false,
  ensureAssigned,
}: Props) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState(() =>
    loadWorkbenchDraft('dispute', disputeId),
  )
  const [mode, setMode] = useState<ComposerMode>('public')
  const [error, setError] = useState('')
  const [macroOpen, setMacroOpen] = useState(false)
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(
    null,
  )
  const [dragging, setDragging] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadingRef = useRef(false)

  useEffect(() => {
    setDraft(loadWorkbenchDraft('dispute', disputeId))
  }, [disputeId])

  useEffect(() => {
    saveWorkbenchDraft('dispute', disputeId, draft)
  }, [disputeId, draft])

  const {
    data,
    isLoading,
    isError,
    error: queryError,
  } = useQuery({
    queryKey: ['dispute-messages', disputeId],
    queryFn: () => disputesApi.listMessages(disputeId, { page: 1, size: 100 }),
  })

  const { data: macrosData } = useQuery({
    queryKey: ['dispute-macros'],
    queryFn: () => disputesApi.listMacros(),
    staleTime: 60_000,
  })
  const macros = macrosData?.items ?? []

  const messages = data?.items ?? []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, disputeId])

  useEffect(() => {
    const socket = getAdminDisputeSocket()

    const onMessage = (payload: DisputeMessageCreatedPayload) => {
      if (payload.disputeId !== disputeId) return
      const next: AdminDisputeMessage = {
        id: payload.message.id,
        actionType: payload.message.actionType,
        isInternal: payload.message.isInternal,
        actorUserId: payload.message.actorUserId,
        actorRole: payload.message.actorRole,
        body: payload.message.body,
        imageUrl: payload.message.imageUrl ?? null,
        createdAt:
          typeof payload.message.createdAt === 'string'
            ? payload.message.createdAt
            : new Date(payload.message.createdAt).toISOString(),
      }
      queryClient.setQueryData(
        ['dispute-messages', disputeId],
        (prev: { items: AdminDisputeMessage[]; pagination: unknown } | undefined) => {
          if (!prev) {
            return { items: [next], pagination: { page: 1, size: 100, totalItems: 1, totalPages: 1 } }
          }
          if (prev.items.some((row) => row.id === next.id)) return prev
          return { ...prev, items: [...prev.items, next] }
        },
      )
    }

    const join = () => {
      socket.emit(DISPUTE_WS_EVENTS.JOIN, { disputeId })
    }

    socket.on(DISPUTE_WS_EVENTS.MESSAGE_CREATED, onMessage)
    socket.on('connect', join)
    if (socket.connected) join()
    else socket.connect()

    return () => {
      socket.emit(DISPUTE_WS_EVENTS.LEAVE, { disputeId })
      socket.off(DISPUTE_WS_EVENTS.MESSAGE_CREATED, onMessage)
      socket.off('connect', join)
    }
  }, [disputeId, queryClient])

  const send = useMutation({
    mutationFn: async (input: SendInput) => {
      if (!input.isInternal && unassigned && ensureAssigned) {
        try {
          await ensureAssigned()
        } catch {
          // 이미 배정됐거나 레이스 — 전송을 한 번 더 시도한다.
        }
      }
      return disputesApi.sendMessage(disputeId, {
        body: input.body,
        isInternal: input.isInternal,
      })
    },
    onSuccess: async (_data, input) => {
      if (input.clearDraft) {
        setDraft('')
        clearWorkbenchDraft('dispute', disputeId)
      }
      setError('')
      await queryClient.invalidateQueries({
        queryKey: ['dispute-messages', disputeId],
      })
      await queryClient.invalidateQueries({ queryKey: ['dispute', disputeId] })
      await queryClient.invalidateQueries({ queryKey: ['disputes'] })
    },
    onError: (e) => setError(formatApiError(e)),
  })

  function handleSend() {
    const body = draft.trim()
    if (!body || send.isPending) return
    send.mutate({
      body,
      isInternal: mode === 'internal',
      clearDraft: true,
    })
  }

  function handleMacroSend(macro: { body: string; isInternal: boolean }) {
    const body = macro.body.trim()
    if (!body || send.isPending) return
    setMacroOpen(false)
    setMode(macro.isInternal ? 'internal' : 'public')
    send.mutate({
      body,
      isInternal: macro.isInternal,
      clearDraft: false,
    })
  }

  function handleFileDragEnter(event: DragEvent) {
    if (!canWrite) return
    if (!isFileDrag(event.dataTransfer)) return
    event.preventDefault()
    setDragging(true)
  }

  function handleFileDragOver(event: DragEvent) {
    if (!canWrite) return
    if (!isFileDrag(event.dataTransfer)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  function handleFileDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    if (!canWrite) return
    void uploadEvidenceFiles(pickEvidenceFiles(event.dataTransfer.files))
  }

  async function uploadEvidenceFiles(files: File[]) {
    if (files.length === 0 || uploadingRef.current) return
    uploadingRef.current = true
    try {
      setError('')
      if (unassigned && ensureAssigned) {
        try {
          await ensureAssigned()
        } catch {
          // 이미 배정됐거나 레이스 — 업로드를 한 번 더 시도한다.
        }
      }
      for (const file of files) {
        await disputesApi.uploadEvidence(disputeId, file)
      }
      await queryClient.invalidateQueries({
        queryKey: ['dispute-messages', disputeId],
      })
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      uploadingRef.current = false
    }
  }

  const isInternal = mode === 'internal'

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
      onDragEnter={handleFileDragEnter}
      onDragOver={handleFileDragOver}
    >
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
            description="당사자 확인 내용이나 내부 메모를 남겨 주세요."
          />
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              sessionUserId={sessionUserId}
              onPreviewImage={(src, alt) => setPreview({ src, alt })}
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
              label="당사자 메시지"
            />
            <ModeTab
              active={isInternal}
              onClick={() => setMode('internal')}
              label="내부 메모"
            />
          </div>
          {isInternal ? (
            <p className="mb-2 text-sm text-text-tertiary">
              사용자에게 공개되지 않는 내부 메모입니다.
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
            onPaste={(e) => {
              const files = pickEvidenceFilesFromClipboard(e.clipboardData)
              if (files.length === 0) return
              e.preventDefault()
              void uploadEvidenceFiles(files)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                handleSend()
              }
            }}
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="relative flex items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                onChange={(e) => {
                  const files = pickEvidenceFiles(e.target.files)
                  e.target.value = ''
                  void uploadEvidenceFiles(files)
                }}
              />
              <button
                type="button"
                title="이미지 첨부"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-ds-sm text-text-secondary hover:bg-bg hover:text-text"
              >
                <Paperclip size={16} />
              </button>
              <button
                type="button"
                title="매크로 바로 보내기"
                onClick={() => setMacroOpen((v) => !v)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-ds-sm text-text-secondary hover:bg-bg hover:text-text"
              >
                <FileText size={16} />
              </button>
              {macroOpen ? (
                <div className="absolute bottom-full left-0 z-10 mb-2 max-h-56 w-72 overflow-y-auto rounded-ds-md border border-border bg-surface p-1 shadow-md">
                  {macros.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-text-tertiary">
                      매크로가 없어요.
                    </p>
                  ) : (
                    macros.map((macro) => (
                      <button
                        key={macro.id}
                        type="button"
                        disabled={send.isPending}
                        className="flex w-full flex-col gap-0.5 rounded-ds-sm px-3 py-2 text-left hover:bg-bg disabled:opacity-50"
                        onClick={() => handleMacroSend(macro)}
                      >
                        <span className="text-sm font-medium text-text">
                          {macro.title}
                          {macro.isInternal ? (
                            <span className="ml-1 text-xs font-normal text-text-tertiary">
                              내부
                            </span>
                          ) : null}
                        </span>
                        <span className="line-clamp-2 text-xs text-text-secondary">
                          {macro.body}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            <Button
              size="sm"
              disabled={!draft.trim() || send.isPending}
              onClick={handleSend}
            >
              {isInternal ? '메모 저장' : '전송'}
            </Button>
          </div>
          {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
        </div>
      ) : (
        <p className="border-t border-border px-5 py-3 text-sm text-text-tertiary">
          종료된 분쟁은 읽기만 할 수 있어요.
        </p>
      )}
      {dragging && canWrite ? (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-brand-soft/90"
          onDragOver={handleFileDragOver}
          onDragLeave={(event) => {
            const related = event.relatedTarget
            if (related instanceof Node && event.currentTarget.contains(related)) {
              return
            }
            setDragging(false)
          }}
          onDrop={handleFileDrop}
        >
          <p className="text-sm font-medium text-brand">
            이미지를 놓으면 증빙으로 첨부돼요
          </p>
        </div>
      ) : null}
      {preview ? (
        <EvidenceLightbox
          src={preview.src}
          alt={preview.alt}
          onClose={() => setPreview(null)}
        />
      ) : null}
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
        'border-b-2 px-3 py-2 text-sm font-medium transition-colors',
        active
          ? 'border-text text-text'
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
  onPreviewImage,
}: {
  message: AdminDisputeMessage
  sessionUserId: string | null
  onPreviewImage: (src: string, alt: string) => void
}) {
  if (message.actorRole === 'SYSTEM') {
    return (
      <p className="text-center text-sm text-text-tertiary">{message.body}</p>
    )
  }

  const mine = message.actorUserId === sessionUserId
  const imageUrl = message.imageUrl
  const label = message.isInternal
    ? '내부 메모'
    : message.actorRole === 'ADMIN'
      ? '상담원'
      : message.actorRole === 'BUYER'
        ? '구매자'
        : '판매자'

  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[75%] rounded-ds-sm px-3.5 py-2.5',
          message.isInternal
            ? 'border border-dashed border-border bg-bg text-text'
            : mine
              ? 'bg-brand text-white'
              : 'bg-bg text-text',
        )}
      >
        <p
          className={cn(
            'text-[11px]',
            mine && !message.isInternal ? 'text-white/70' : 'text-text-tertiary',
          )}
        >
          {label}
        </p>
        {imageUrl ? (
          <button
            type="button"
            onClick={() =>
              onPreviewImage(evidenceSrc(imageUrl), message.body || '증빙')
            }
            className="mt-2 block cursor-zoom-in"
          >
            <img
              src={evidenceSrc(imageUrl)}
              alt={message.body || '증빙'}
              className="max-h-48 max-w-full rounded-ds-sm object-contain"
            />
          </button>
        ) : (
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
            {message.body}
          </p>
        )}
        <p
          className={cn(
            'mt-1 text-[11px]',
            mine && !message.isInternal ? 'text-white/70' : 'text-text-tertiary',
          )}
        >
          {formatDateTime(message.createdAt)}
        </p>
      </div>
    </div>
  )
}
