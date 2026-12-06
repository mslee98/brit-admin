import { Button, ConfirmDialog, EmptyState } from '@/design-system'
import { DisputeChatPane } from '@/features/inbox/DisputeChatPane'
import { DisputeSummaryBar } from '@/features/inbox/DisputeSummaryBar'
import { isOpenDisputeStatus } from '@/features/inbox/disputeCopy'
import type { InspectorView } from '@/features/inbox/inspectorView'
import {
  TradeActionDrawer,
  type TradeActionKind,
} from '@/features/p2p/drawers/TradeActionDrawer'
import { tradeLabels } from '@/features/p2p/lib/p2pCopy'
import { disputesApi } from '@/shared/api/disputes'
import { formatApiError } from '@/shared/api/types'
import { canManageTradeExceptions } from '@/shared/auth/session'
import { cn } from '@/shared/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Props = {
  disputeId: string
  sessionUserId: string | null
  onInspect: (view: InspectorView) => void
  showResolveFooter: boolean
  resolvePickerOpen: boolean
  onOpenResolve: () => void
  onCloseResolve: () => void
}

type ResolveChoice = Extract<
  TradeActionKind,
  'forceComplete' | 'forceCancel' | 'resume'
>

export function DisputeWorkbenchPane({
  disputeId,
  sessionUserId,
  onInspect,
  showResolveFooter,
  resolvePickerOpen,
  onOpenResolve,
  onCloseResolve,
}: Props) {
  const queryClient = useQueryClient()
  const canResolve = canManageTradeExceptions()
  const [action, setAction] = useState<TradeActionKind | null>(null)
  const [takeoverConfirmOpen, setTakeoverConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  const {
    data: dispute,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['dispute', disputeId],
    queryFn: () => disputesApi.getDetail(disputeId),
  })

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['dispute', disputeId] })
    await queryClient.invalidateQueries({ queryKey: ['disputes'] })
    await queryClient.invalidateQueries({
      queryKey: ['dispute-messages', disputeId],
    })
  }

  const assign = useMutation({
    mutationFn: () => disputesApi.assign(disputeId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  const takeover = useMutation({
    mutationFn: () => disputesApi.takeover(disputeId),
    onSuccess: async () => {
      setError('')
      await refresh()
    },
    onError: (e) => setError(formatApiError(e)),
  })

  if (isLoading) {
    return <p className="p-5 text-sm text-text-secondary">불러오는 중이에요…</p>
  }

  if (isError || !dispute) {
    return (
      <EmptyState
        title="분쟁을 찾을 수 없어요"
        description="목록에서 다른 건을 선택해 주세요."
      />
    )
  }

  const open = isOpenDisputeStatus(dispute.status)
  const unassigned = dispute.status === 'OPEN_UNASSIGNED'
  const isMine = dispute.assignedAdminUserId === sessionUserId
  const canTakeover = canResolve && open && !isMine && !unassigned

  function pickResolve(kind: ResolveChoice) {
    onCloseResolve()
    setAction(kind)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <DisputeSummaryBar
        dispute={dispute}
        onInspect={onInspect}
        unassigned={unassigned}
        assignPending={assign.isPending}
        onAssign={open ? () => assign.mutate() : undefined}
        canTakeover={canTakeover}
        takeoverPending={takeover.isPending}
        onTakeover={() => setTakeoverConfirmOpen(true)}
      />

      <DisputeChatPane
        disputeId={disputeId}
        sessionUserId={sessionUserId}
        canWrite={open}
        unassigned={unassigned}
        ensureAssigned={() => assign.mutateAsync()}
      />

      {error ? <p className="shrink-0 px-5 py-2 text-sm text-danger">{error}</p> : null}

      {showResolveFooter && open && canResolve ? (
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-5 py-3">
          <Button size="sm" onClick={onOpenResolve}>
            분쟁 해결하기
          </Button>
        </div>
      ) : null}

      {resolvePickerOpen ? (
        <ResolvePicker
          buyerReportedPaidAt={dispute.trade.buyerReportedPaidAt}
          onClose={onCloseResolve}
          onPick={pickResolve}
        />
      ) : null}

      <ConfirmDialog
        open={takeoverConfirmOpen}
        title="이 상담을 인수할까요?"
        description="다른 담당자가 맡고 있던 분쟁을 내가 이어받아요."
        outcomes={[
          '이전 담당자의 배정이 해제돼요.',
          '이후 메시지·판결은 내 계정으로 기록돼요.',
        ]}
        confirmLabel="인수"
        danger
        onClose={() => setTakeoverConfirmOpen(false)}
        onConfirm={async () => {
          await takeover.mutateAsync()
          setTakeoverConfirmOpen(false)
        }}
      />

      <TradeActionDrawer
        open={action !== null}
        kind={action}
        trade={{
          id: dispute.tradeId,
          tradeNumber: dispute.tradeNumber,
          buyerReportedPaidAt: dispute.trade.buyerReportedPaidAt,
        }}
        onClose={() => setAction(null)}
        onDone={refresh}
      />
    </div>
  )
}

function ResolvePicker({
  buyerReportedPaidAt,
  onClose,
  onPick,
}: {
  buyerReportedPaidAt: string | null
  onClose: () => void
  onPick: (kind: ResolveChoice) => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-labelledby="resolve-picker-title"
        className="w-full max-w-md rounded-ds border border-border bg-surface shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-border px-5 py-4">
          <h3 id="resolve-picker-title" className="text-base font-semibold text-text">
            분쟁 해결
          </h3>
          <p className="mt-1 text-sm text-text-secondary">
            어떻게 처리할까요? 선택 후 사유를 확인하고 실행해요.
          </p>
        </div>
        <div className="space-y-2 p-4">
          <ResolveOption
            title="거래 완료"
            description="판매자 계좌에 입금이 확인됐어요. Coin을 구매자에게 이전해요."
            actionLabel={tradeLabels.actionForceComplete}
            onClick={() => onPick('forceComplete')}
          />
          <ResolveOption
            title="거래 취소"
            description="입금되지 않았거나 환불이 확인됐어요. 판매 Coin 예약을 풀어요."
            actionLabel={tradeLabels.actionForceCancel}
            danger
            onClick={() => onPick('forceCancel')}
          />
          <ResolveOption
            title="입금 대기로 재개"
            description="아직 입금이 없고 다시 입금을 받아야 해요. 분쟁 전 단계와 상관없이 구매자 입금 대기로 돌아가고, 입금 완료 표시가 지워져요."
            actionLabel={tradeLabels.actionResume}
            warning={
              buyerReportedPaidAt
                ? '구매자가 입금 완료를 눌렀던 거래예요. 이중 입금에 주의하세요.'
                : undefined
            }
            onClick={() => onPick('resume')}
          />
        </div>
        <div className="flex justify-end border-t border-border px-5 py-3">
          <Button variant="secondary" size="sm" onClick={onClose}>
            취소
          </Button>
        </div>
      </div>
    </div>
  )
}

function ResolveOption({
  title,
  description,
  actionLabel,
  warning,
  danger,
  onClick,
}: {
  title: string
  description: string
  actionLabel: string
  warning?: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full rounded-ds-sm border border-border px-4 py-3 text-left transition-colors hover:bg-bg',
        danger && 'hover:border-danger/40',
      )}
    >
      <p
        className={cn(
          'text-sm font-semibold',
          danger ? 'text-danger' : 'text-text',
        )}
      >
        {title}
      </p>
      <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
      {warning ? (
        <p className="mt-1 text-sm font-medium text-danger">{warning}</p>
      ) : null}
      <p className="mt-1 text-xs text-text-tertiary">{actionLabel}</p>
    </button>
  )
}
