import {
  Amount,
  Badge,
  Button,
  DefinitionList,
  LinkCell,
  OutcomeNotice,
  PanelLoadState,
  PanelSection,
  SidePanel,
} from '@/design-system'
import {
  disputeReasonLabel,
  disputeStatusLabel,
} from '@/features/inbox/disputeCopy'
import { TradeActionDrawer } from '@/features/p2p/drawers/TradeActionDrawer'
import {
  tradeEventLabel,
  tradeStatusLabel,
  tradeStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { workbenchPath } from '@/features/workbench/workbenchTypes'
import { tradesApi } from '@/shared/api/trades'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { DisputeStatus } from '@/shared/types/disputes'
import type { AdminTradeListItem } from '@/shared/types/p2p'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

const RECENT_EVENTS = 3

/**
 * 거래 목록 옆 패널 — 진행 상황·당사자·받는 계좌·최근 이벤트.
 * 패널 작업은 "분쟁으로 넘기기" 하나. 입금 초과(늦은 입금·미입금)와
 * 분쟁 판결은 확정 버튼을 한 곳에 두려고 워크벤치로 보낸다.
 */
export function TradeSidePanel({
  tradeId,
  row,
  onClose,
}: {
  tradeId: string
  row?: AdminTradeListItem
  onClose: () => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [disputeOpen, setDisputeOpen] = useState(false)

  const query = useQuery({
    queryKey: ['trade', tradeId],
    queryFn: () => tradesApi.getDetail(tradeId),
  })
  const trade = query.data
  const status = trade?.status ?? row?.status

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['trade', tradeId] }),
      queryClient.invalidateQueries({ queryKey: ['trades'] }),
      queryClient.invalidateQueries({ queryKey: ['work-queue'] }),
      queryClient.invalidateQueries({ queryKey: ['ops-summary'] }),
    ])
  }

  const frame = {
    label: '거래',
    eyebrow: '거래',
    title: trade?.tradeNumber ?? row?.tradeNumber ?? '불러오는 중이에요…',
    meta: status ? (
      <Badge tone={tradeStatusTone(status)}>{tradeStatusLabel(status)}</Badge>
    ) : null,
    onClose,
    expandTo: `/trades/${tradeId}`,
  }

  if (!trade) {
    return (
      <SidePanel {...frame}>
        <PanelLoadState
          error={query.isError ? query.error : null}
          errorTitle="거래를 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </SidePanel>
    )
  }

  const dispute = trade.dispute
  const timeout = trade.status === 'PAYMENT_TIMEOUT'
  const disputed = trade.status === 'DISPUTED'
  const closed = trade.status === 'COMPLETED' || trade.status === 'CANCELLED'
  const canDispute = !closed && !disputed
  const workbenchHref = timeout
    ? workbenchPath('timeout', trade.id)
    : disputed && dispute
      ? workbenchPath('dispute', dispute.id)
      : null

  let footer: ReactNode = null
  let footerHint: ReactNode = null
  if (workbenchHref) {
    footer = (
      <>
        {canDispute ? (
          <Button variant="weak" size="lg" onClick={() => setDisputeOpen(true)}>
            분쟁으로 넘기기
          </Button>
        ) : null}
        <Button size="lg" onClick={() => navigate(workbenchHref)}>
          워크벤치에서 처리
        </Button>
      </>
    )
  } else if (canDispute) {
    footer = (
      <Button variant="weak" size="lg" onClick={() => setDisputeOpen(true)}>
        분쟁으로 넘기기
      </Button>
    )
  } else {
    footerHint = <span>끝난 거래라 조회만 할 수 있어요.</span>
  }

  const events = [...trade.events]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT_EVENTS)

  return (
    <>
      <SidePanel {...frame} footer={footer} footerHint={footerHint}>
        <div className="flex flex-col gap-5">
          <div>
            <Amount value={trade.coinAmount} unit="Coin" size="display" />
            <p className="mt-1 text-sm text-text-secondary">
              입금액 {formatCoinAmount(trade.paymentAmount)}원
            </p>
          </div>

          {timeout ? (
            <OutcomeNotice
              tone="warning"
              title="입금 기한이 지났어요"
              items={[
                {
                  label: '늦은 입금·미입금 처리는 워크벤치에서 해요.',
                  onClick: () => navigate(workbenchPath('timeout', trade.id)),
                },
              ]}
            />
          ) : null}
          {disputed && dispute ? (
            <OutcomeNotice
              tone="danger"
              title={`분쟁 ${dispute.disputeNumber}`}
              items={[
                `${disputeReasonLabel(dispute.reasonCode)} · ${disputeStatusLabel(dispute.status as DisputeStatus)}`,
                {
                  label: '판결(거래 재개·강제 완료·강제 취소)은 워크벤치에서 해요.',
                  onClick: () => navigate(workbenchPath('dispute', dispute.id)),
                },
              ]}
            />
          ) : null}

          <PanelSection title="진행">
            <DefinitionList
              dense
              items={[
                { label: '입금 기한', value: formatDateTime(trade.buyerPaymentDueAt) },
                { label: '입금 표시', value: formatDateTime(trade.buyerReportedPaidAt) },
                {
                  label: '판매자 확인 기한',
                  value: formatDateTime(trade.sellerConfirmationDueAt),
                },
                { label: '판매자 확인', value: formatDateTime(trade.sellerConfirmedAt) },
                {
                  label: '완료/취소',
                  value: formatDateTime(trade.completedAt ?? trade.cancelledAt),
                },
              ]}
            />
          </PanelSection>

          <PanelSection title="당사자">
            <DefinitionList
              dense
              items={[
                {
                  label: '구매자',
                  value: (
                    <LinkCell to={`/users/${trade.buyer.userId}`}>
                      {trade.buyer.name} ({trade.buyer.loginId})
                    </LinkCell>
                  ),
                },
                {
                  label: '판매자',
                  value: (
                    <LinkCell to={`/users/${trade.seller.userId}`}>
                      {trade.seller.name} ({trade.seller.loginId})
                    </LinkCell>
                  ),
                },
                {
                  label: '구매 주문',
                  value: (
                    <LinkCell to={`/orders/buy/${trade.buyOrder.id}`}>
                      {trade.buyOrder.orderNumber}
                    </LinkCell>
                  ),
                },
                {
                  label: '판매 주문',
                  value: (
                    <LinkCell to={`/orders/sell/${trade.sellOrder.id}`}>
                      {trade.sellOrder.orderNumber}
                    </LinkCell>
                  ),
                },
              ]}
            />
          </PanelSection>

          <PanelSection title="받는 계좌" aside="거래 생성 시점">
            <DefinitionList
              dense
              items={[
                { label: '은행', value: trade.sellerBankAccount.bankName },
                { label: '계좌', value: trade.sellerBankAccount.accountNumber },
                { label: '예금주', value: trade.sellerBankAccount.holderName },
              ]}
            />
          </PanelSection>

          <PanelSection
            title="최근 이벤트"
            aside={trade.events.length > RECENT_EVENTS ? `전체 ${trade.events.length}건은 상세 ↗` : null}
          >
            {events.length === 0 ? (
              <p className="text-sm text-text-tertiary">이벤트가 없어요.</p>
            ) : (
              <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border">
                {events.map((e) => (
                  <li
                    key={`${e.eventCode}-${e.createdAt}`}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                  >
                    <span className="text-text">{tradeEventLabel(e.eventCode)}</span>
                    <span className="text-text-tertiary">{formatDateTime(e.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </PanelSection>
        </div>
      </SidePanel>

      <TradeActionDrawer
        open={disputeOpen}
        kind="dispute"
        trade={trade}
        onClose={() => setDisputeOpen(false)}
        onDone={refresh}
      />
    </>
  )
}
