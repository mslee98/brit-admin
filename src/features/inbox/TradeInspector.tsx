import { Badge, DefinitionList, EmptyState } from '@/design-system'
import { InspectorExternalLink } from '@/features/inbox/InspectorExternalLink'
import {
  disputeStatusLabel,
  disputeStatusTone,
} from '@/features/inbox/disputeCopy'
import { TRADE_INSPECTOR_RECENT_EVENT_COUNT } from '@/features/inbox/inspectorView'
import { tradeEventLabel, tradeStatusLabel } from '@/features/p2p/lib/p2pCopy'
import { disputesApi } from '@/shared/api/disputes'
import { tradesApi } from '@/shared/api/trades'
import {
  formatCoinAmount,
  formatDateTime,
  formatTime,
} from '@/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

type Props = {
  tradeId: string
  disputeId: string
}

export function TradeInspector({ tradeId, disputeId }: Props) {
  const [lotsOpen, setLotsOpen] = useState(false)
  const { data: dispute } = useQuery({
    queryKey: ['dispute', disputeId],
    queryFn: () => disputesApi.getDetail(disputeId),
  })
  const { data: trade, isLoading, isError } = useQuery({
    queryKey: ['trade', tradeId],
    queryFn: () => tradesApi.getDetail(tradeId),
    retry: false,
  })

  if (isLoading && !dispute) {
    return <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
  }

  const snapshot = dispute?.trade
  if (isError && !snapshot) {
    return (
      <EmptyState
        title="거래 정보를 찾을 수 없어요"
        description="전체 거래 페이지에서 확인해 주세요."
      />
    )
  }

  const tradeNumber = trade?.tradeNumber ?? snapshot?.tradeNumber ?? '—'
  const status = trade?.status ?? snapshot?.status
  const amount = trade?.paymentAmount ?? snapshot?.paymentAmount ?? dispute?.paymentAmount
  const coinAmount = trade?.coinAmount ?? snapshot?.coinAmount
  const events = trade?.events ?? snapshot?.events ?? []
  const recentEvents = [...events]
    .slice(-TRADE_INSPECTOR_RECENT_EVENT_COUNT)
    .reverse()
  const locked =
    trade?.coinLots.reduce((sum, lot) => {
      const allocated = BigInt(lot.allocatedAmount || '0')
      const transferred = BigInt(lot.transferredAmount || '0')
      const returned = BigInt(lot.returnedAmount || '0')
      return sum + (allocated - transferred - returned)
    }, 0n) ?? 0n

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">{tradeNumber}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {status ? (
            <span className="text-sm text-text-secondary">
              {tradeStatusLabel(status)}
            </span>
          ) : null}
          {dispute ? (
            <Badge tone={disputeStatusTone(dispute.status)}>
              {disputeStatusLabel(dispute.status)}
            </Badge>
          ) : null}
        </div>
        <p className="mt-2 text-base font-semibold tabular-nums text-text">
          {formatCoinAmount(amount)}원
        </p>
      </div>

      {trade ? (
        <div className="border-b border-border px-4 py-4">
          <p className="text-sm font-medium text-text">주문</p>
          <DefinitionList
            className="mt-3"
            dense
            items={[
              { label: '구매 주문', value: trade.buyOrder.orderNumber },
              { label: '판매 주문', value: trade.sellOrder.orderNumber },
              {
                label: '매칭',
                value: formatDateTime(trade.createdAt),
              },
            ]}
          />
        </div>
      ) : null}

      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">입금</p>
        <DefinitionList
          className="mt-3"
          dense
          items={[
            {
              label: '입금 선언',
              value: formatDateTime(
                trade?.buyerReportedPaidAt ?? snapshot?.buyerReportedPaidAt ?? null,
              ),
            },
            {
              label: '판매자 확인',
              value: trade?.sellerConfirmedAt
                ? formatDateTime(trade.sellerConfirmedAt)
                : '미확인',
            },
            {
              label: '은행',
              value:
                trade?.sellerBankAccount.bankName ??
                snapshot?.sellerBankAccount.bankName ??
                '—',
            },
            {
              label: '계좌',
              value:
                trade?.sellerBankAccount.accountNumber ??
                snapshot?.sellerBankAccount.accountNumber ??
                '—',
            },
            {
              label: '예금주',
              value:
                trade?.sellerBankAccount.holderName ??
                snapshot?.sellerBankAccount.holderName ??
                '—',
            },
          ]}
        />
      </div>

      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">Coin</p>
        <p className="mt-2 text-sm text-text">
          {formatCoinAmount(coinAmount)} Coin
          {locked > 0n ? ` · ${formatCoinAmount(locked.toString())} 잠금` : ''}
        </p>
        {status === 'COIN_TRANSFERRING' ? (
          <p className="mt-1 text-sm text-text-tertiary">이전 대기</p>
        ) : null}
        {trade && trade.coinLots.length > 0 ? (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setLotsOpen((open) => !open)}
              className="text-sm font-medium text-text-secondary hover:text-text"
            >
              {lotsOpen ? '자산 이동 상세 접기' : '자산 이동 상세 펼치기'}
            </button>
            {lotsOpen ? (
              <ul className="mt-2 space-y-2">
                {trade.coinLots.map((lot) => (
                  <li
                    key={lot.coinLotId}
                    className="rounded-ds-sm border border-border px-3 py-2 text-sm"
                  >
                    <p className="text-text-tertiary">
                      들어온 Coin {lot.coinLotId.slice(0, 8)}
                    </p>
                    <p className="mt-1 tabular-nums text-text">
                      할당 {formatCoinAmount(lot.allocatedAmount)} · 이전{' '}
                      {formatCoinAmount(lot.transferredAmount)} · 반환{' '}
                      {formatCoinAmount(lot.returnedAmount)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">최근 이벤트</p>
        {recentEvents.length === 0 ? (
          <p className="mt-2 text-sm text-text-tertiary">이벤트가 없어요.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {recentEvents.map((event) => (
              <li
                key={`${event.eventCode}-${event.createdAt}`}
                className="flex items-start gap-2 text-sm"
              >
                <span className="shrink-0 tabular-nums text-text-tertiary">
                  {formatTime(event.createdAt)}
                </span>
                <span className="min-w-0 text-text">
                  {tradeEventLabel(event.eventCode)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="px-4 py-4">
        <InspectorExternalLink href={`/trades/${tradeId}`}>
          전체 거래 페이지에서 보기
        </InspectorExternalLink>
      </div>
    </div>
  )
}
