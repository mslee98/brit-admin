import { Button, ConfirmDialog, EmptyState, Input } from '@/design-system'
import { InquiryChatPane } from '@/features/inbox/InquiryChatPane'
import {
  isOpenSupportStatus,
  supportEscalatedLabel,
  supportOpsStatusLabel,
  supportStatusLabel,
  supportTopicLabel,
} from '@/features/inbox/inquiryCopy'
import { supportApi } from '@/shared/api/support'
import { formatApiError } from '@/shared/api/types'
import { canManageTradeExceptions } from '@/shared/auth/session'
import type { SupportEscalatedTo } from '@/shared/types/support'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Props = {
  conversationId: string
  sessionUserId: string | null
}

const ESCALATE_TARGETS: SupportEscalatedTo[] = [
  'DISPUTE',
  'REVIEW',
  'INVESTIGATION',
  'RECOVERY',
]

export function InquiryWorkbenchPane({
  conversationId,
  sessionUserId,
}: Props) {
  const queryClient = useQueryClient()
  const canTakeoverRole = canManageTradeExceptions()
  const [error, setError] = useState('')
  const [takeoverConfirmOpen, setTakeoverConfirmOpen] = useState(false)
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false)
  const [escalateOpen, setEscalateOpen] = useState(false)
  const [escalateTarget, setEscalateTarget] =
    useState<SupportEscalatedTo>('DISPUTE')
  const [disputeIdInput, setDisputeIdInput] = useState('')

  const {
    data: conversation,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['support', conversationId],
    queryFn: () => supportApi.getDetail(conversationId),
    refetchInterval: 10_000,
  })

  async function refresh() {
    await queryClient.invalidateQueries({
      queryKey: ['support', conversationId],
    })
    await queryClient.invalidateQueries({
      queryKey: ['support-messages', conversationId],
    })
    await queryClient.invalidateQueries({ queryKey: ['work-queue'] })
  }

  const assign = useMutation({
    mutationFn: () => supportApi.assign(conversationId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  const takeover = useMutation({
    mutationFn: () => supportApi.takeover(conversationId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  const hold = useMutation({
    mutationFn: () => supportApi.hold(conversationId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  const close = useMutation({
    mutationFn: () => supportApi.close(conversationId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  const escalate = useMutation({
    mutationFn: () =>
      supportApi.escalate(conversationId, {
        target: escalateTarget,
        disputeId:
          escalateTarget === 'DISPUTE' ? disputeIdInput.trim() || undefined : undefined,
      }),
    onSuccess: async () => {
      setError('')
      setEscalateOpen(false)
      setDisputeIdInput('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  if (isLoading) {
    return <p className="p-5 text-sm text-text-secondary">불러오는 중이에요…</p>
  }

  if (isError || !conversation) {
    return (
      <EmptyState
        title="상담을 찾을 수 없어요"
        description="목록에서 다른 건을 선택해 주세요."
      />
    )
  }

  const open = isOpenSupportStatus(conversation.status)
  const unassigned = conversation.assigneeAdminId == null
  const isMine = conversation.assigneeAdminId === sessionUserId
  const canTakeover =
    canTakeoverRole && open && !isMine && !unassigned

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 space-y-2 border-b border-border px-5 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-text">
              {supportTopicLabel(conversation.topic)}
            </h2>
            <p className="mt-0.5 text-sm text-text-secondary">
              {conversation.userNickname ?? conversation.userLoginId ?? conversation.userId}
              {' · '}
              {supportStatusLabel(conversation.status)}
              {' · '}
              {supportOpsStatusLabel(conversation.opsStatus)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {open && unassigned ? (
              <Button
                size="sm"
                disabled={assign.isPending}
                onClick={() => assign.mutate()}
              >
                배정받기
              </Button>
            ) : null}
            {canTakeover ? (
              <Button
                size="sm"
                variant="secondary"
                disabled={takeover.isPending}
                onClick={() => setTakeoverConfirmOpen(true)}
              >
                인수
              </Button>
            ) : null}
            {open ? (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={hold.isPending}
                  onClick={() => hold.mutate()}
                >
                  보류
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEscalateOpen(true)}
                >
                  이관
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setCloseConfirmOpen(true)}
                >
                  문의 종료
                </Button>
              </>
            ) : null}
          </div>
        </div>
        {conversation.leafId ? (
          <p className="text-xs text-text-tertiary">
            가이드 리프: {conversation.leafId}
            {conversation.tradeId ? ` · 거래 ${conversation.tradeId}` : ''}
          </p>
        ) : null}
      </div>

      <InquiryChatPane
        conversationId={conversationId}
        sessionUserId={sessionUserId}
        canWrite={open}
        unassigned={unassigned}
        ensureAssigned={() => assign.mutateAsync()}
      />

      {error ? (
        <p className="shrink-0 px-5 py-2 text-sm text-danger">{error}</p>
      ) : null}

      <ConfirmDialog
        open={takeoverConfirmOpen}
        title="이 상담을 인수할까요?"
        description="다른 담당자가 맡고 있던 일반 상담을 내가 이어받아요."
        outcomes={[
          '이전 담당자의 배정이 해제돼요.',
          '이후 메시지는 내 계정으로 기록돼요.',
        ]}
        confirmLabel="인수"
        danger
        onClose={() => setTakeoverConfirmOpen(false)}
        onConfirm={async () => {
          await takeover.mutateAsync()
          setTakeoverConfirmOpen(false)
        }}
      />

      <ConfirmDialog
        open={closeConfirmOpen}
        title="상담을 종료할까요?"
        description="문의만 종료돼요. 거래·분쟁·심사 상태는 바뀌지 않아요."
        outcomes={['고객은 더 이상 이 세션에 메시지를 보낼 수 없어요.']}
        confirmLabel="종료"
        onClose={() => setCloseConfirmOpen(false)}
        onConfirm={async () => {
          await close.mutateAsync()
          setCloseConfirmOpen(false)
        }}
      />

      {escalateOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="presentation"
          onClick={() => setEscalateOpen(false)}
        >
          <div
            role="dialog"
            aria-labelledby="escalate-title"
            className="w-full max-w-md rounded-ds border border-border bg-surface p-5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="escalate-title"
              className="text-base font-semibold text-text"
            >
              다른 업무로 연결
            </h3>
            <p className="mt-1 text-sm text-text-secondary">
              상담 상태는 이관됨으로 바뀌고, 종결은 별도예요. 분쟁 테이블에
              문의를 넣지 않아요.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {ESCALATE_TARGETS.map((target) => (
                <button
                  key={target}
                  type="button"
                  className={
                    escalateTarget === target
                      ? 'rounded-ds-sm bg-primary px-3 py-1.5 text-sm text-white'
                      : 'rounded-ds-sm border border-border px-3 py-1.5 text-sm text-text'
                  }
                  onClick={() => setEscalateTarget(target)}
                >
                  {supportEscalatedLabel(target)}
                </button>
              ))}
            </div>
            {escalateTarget === 'DISPUTE' ? (
              <div className="mt-3">
                <label className="mb-1 block text-sm text-text-secondary">
                  분쟁 ID (필수)
                </label>
                <Input
                  value={disputeIdInput}
                  onChange={(e) => setDisputeIdInput(e.target.value)}
                  placeholder="uuid"
                />
              </div>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEscalateOpen(false)}
              >
                취소
              </Button>
              <Button
                size="sm"
                disabled={
                  escalate.isPending ||
                  (escalateTarget === 'DISPUTE' && !disputeIdInput.trim())
                }
                onClick={() => escalate.mutate()}
              >
                연결
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
