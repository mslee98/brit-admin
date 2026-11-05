import { Badge, Button } from '@/design-system'
import { evidenceMessages } from '@/features/inbox/evidence'
import {
  disputeNextStepHint,
  disputePriorityLabel,
  disputeReasonLabel,
  disputeStatusLabel,
  disputeStatusTone,
} from '@/features/inbox/disputeCopy'
import type { InspectorView } from '@/features/inbox/inspectorView'
import { disputesApi } from '@/shared/api/disputes'
import { cn, formatCoinAmount } from '@/shared/lib/utils'
import type { AdminDisputeDetail } from '@/shared/types/disputes'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

type Props = {
  dispute: AdminDisputeDetail
  onInspect: (view: InspectorView) => void
  unassigned: boolean
  assignPending?: boolean
  onAssign?: () => void
  canTakeover?: boolean
  takeoverPending?: boolean
  onTakeover?: () => void
}

export function DisputeSummaryBar({
  dispute,
  onInspect,
  unassigned,
  assignPending,
  onAssign,
  canTakeover,
  takeoverPending,
  onTakeover,
}: Props) {
  const eventCount = dispute.trade.events.length
  const { data: messagesData } = useQuery({
    queryKey: ['dispute-messages', dispute.id],
    queryFn: () => disputesApi.listMessages(dispute.id, { page: 1, size: 100 }),
  })
  const evidenceCount = evidenceMessages(messagesData?.items ?? []).length
  const buyerLabel = dispute.buyer.name || dispute.buyer.loginId || '—'
  const sellerLabel = dispute.seller.name || dispute.seller.loginId || '—'

  return (
    <div className="shrink-0 border-b border-border px-5 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <InspectToken onClick={() => onInspect({ kind: 'trade' })}>
              <span className="truncate text-base font-semibold text-text">
                {dispute.disputeNumber}
              </span>
            </InspectToken>
            <Badge tone={disputeStatusTone(dispute.status)}>
              {disputeStatusLabel(dispute.status)}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            {disputeReasonLabel(dispute.reasonCode)} ·{' '}
            <InspectToken onClick={() => onInspect({ kind: 'trade' })}>
              {formatCoinAmount(dispute.paymentAmount)}원
            </InspectToken>
            {' · '}
            {disputePriorityLabel(dispute.priority)}
          </p>
          <p className="mt-0.5 truncate text-sm text-text-tertiary">
            구매자{' '}
            {dispute.buyer.userId ? (
              <InspectToken
                onClick={() =>
                  onInspect({
                    kind: 'customer',
                    userId: dispute.buyer.userId,
                    role: 'buyer',
                  })
                }
              >
                {buyerLabel}
              </InspectToken>
            ) : (
              buyerLabel
            )}{' '}
            → 판매자{' '}
            {dispute.seller.userId ? (
              <InspectToken
                onClick={() =>
                  onInspect({
                    kind: 'customer',
                    userId: dispute.seller.userId,
                    role: 'seller',
                  })
                }
              >
                {sellerLabel}
              </InspectToken>
            ) : (
              sellerLabel
            )}
          </p>
          <p className="mt-1 text-sm text-text-tertiary">
            {disputeNextStepHint(dispute.status)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {unassigned && onAssign ? (
            <Button size="sm" disabled={assignPending} onClick={onAssign}>
              이 상담 맡기
            </Button>
          ) : null}
          {canTakeover && onTakeover ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={takeoverPending}
              onClick={onTakeover}
            >
              인수
            </Button>
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <ChipButton onClick={() => onInspect({ kind: 'context', tab: 'trade' })}>
          거래정보
        </ChipButton>
        <ChipButton
          onClick={() => onInspect({ kind: 'context', tab: 'evidence' })}
        >
          증빙{evidenceCount > 0 ? ` ${evidenceCount}` : ''}
        </ChipButton>
        <ChipButton
          onClick={() => onInspect({ kind: 'context', tab: 'events' })}
        >
          이벤트{eventCount > 0 ? ` ${eventCount}` : ''}
        </ChipButton>
        <ChipButton
          onClick={() => onInspect({ kind: 'context', tab: 'parties' })}
        >
          사용자
        </ChipButton>
      </div>
    </div>
  )
}

function InspectToken({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-ds-sm px-0.5 hover:bg-bg"
    >
      {children}
    </button>
  )
}

function ChipButton({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center rounded-ds-sm border border-border bg-bg px-2.5 text-sm font-medium text-text-secondary hover:text-text',
      )}
    >
      {children}
    </button>
  )
}
