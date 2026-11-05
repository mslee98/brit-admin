import { Button, EmptyState } from '@/design-system'
import { CustomerInspector } from '@/features/inbox/CustomerInspector'
import { DisputeContextPanel } from '@/features/inbox/DisputeContextPanel'
import { TradeInspector } from '@/features/inbox/TradeInspector'
import { isOpenDisputeStatus } from '@/features/inbox/disputeCopy'
import type { InspectorView } from '@/features/inbox/inspectorView'
import { disputesApi } from '@/shared/api/disputes'
import { canManageTradeExceptions } from '@/shared/auth/session'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'

type Props = {
  disputeId: string
  view: InspectorView
  onViewChange: (view: InspectorView) => void
  onBack: () => void
  onResolve: () => void
}

/** 스크롤 영역 + 열린 분쟁이면 스티키 해결 CTA. 상태는 InboxPage가 소유한다. */
export function InspectorSlot({
  disputeId,
  view,
  onViewChange,
  onBack,
  onResolve,
}: Props) {
  const { data: dispute } = useQuery({
    queryKey: ['dispute', disputeId],
    queryFn: () => disputesApi.getDetail(disputeId),
  })

  const disputeOpen = isOpenDisputeStatus(dispute?.status)
  const canResolve = canManageTradeExceptions() && disputeOpen

  const backLabel =
    view.kind === 'customer'
      ? '사용자 정보'
      : view.kind === 'trade'
        ? '거래 정보'
        : null

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {backLabel ? (
        <header className="shrink-0 border-b border-border px-3 py-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-sm font-medium text-text hover:text-text-secondary"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
            {backLabel}
          </button>
        </header>
      ) : null}

      <div className="min-h-0 flex-1 overflow-hidden">
        {view.kind === 'context' ? (
          <DisputeContextPanel
            disputeId={disputeId}
            tab={view.tab}
            onTabChange={(tab) => onViewChange({ kind: 'context', tab })}
            onInspectParty={(userId, role) =>
              onViewChange({ kind: 'customer', userId, role })
            }
            onInspectTrade={() => onViewChange({ kind: 'trade' })}
          />
        ) : null}
        {view.kind === 'customer' ? (
          <div className="h-full min-h-0 overflow-y-auto">
            <CustomerInspector
              userId={view.userId}
              role={view.role}
              fallbackParty={
                view.role === 'buyer' ? dispute?.buyer : dispute?.seller
              }
              currentTradeId={dispute?.tradeId}
            />
          </div>
        ) : null}
        {view.kind === 'trade' ? (
          <div className="h-full min-h-0 overflow-y-auto">
            {dispute ? (
              <TradeInspector
                tradeId={dispute.tradeId}
                disputeId={disputeId}
              />
            ) : (
              <EmptyState title="거래를 불러오는 중이에요" />
            )}
          </div>
        ) : null}
      </div>

      {canResolve ? (
        <div className="shrink-0 border-t border-border p-4">
          <Button className="w-full" onClick={onResolve}>
            분쟁 해결하기
          </Button>
        </div>
      ) : null}
    </div>
  )
}
