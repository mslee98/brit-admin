import {
  BackLink,
  Badge,
  Button,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  PageHeader,
  Section,
  Surface,
  Tabs,
} from '@/design-system'
import { TradeActionDrawer } from '@/features/p2p/drawers/TradeActionDrawer'
import {
  formatSeconds,
  tradeEventLabel,
  tradeLabels,
  tradeStatusLabel,
  tradeStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { tradesApi } from '@/shared/api/trades'
import { ApiError } from '@/shared/api/types'
import { canManageTradeExceptions } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { AdminTradeEvent } from '@/shared/types/p2p'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: tradeLabels.tabSummary },
  { id: 'events', label: tradeLabels.tabEvents },
  { id: 'lots', label: tradeLabels.tabLots },
] as const

type TabId = (typeof TABS)[number]['id']
type ActionKind = 'late' | 'unpaid' | 'dispute'

export function TradeDetailPage() {
  const { tradeId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const queryClient = useQueryClient()
  const canException = canManageTradeExceptions()
  const [action, setAction] = useState<ActionKind | null>(null)

  const {
    data: trade,
    isLoading,
    error,
    isError,
  } = useQuery({
    queryKey: ['trade', tradeId],
    queryFn: () => tradesApi.getDetail(tradeId),
    enabled: Boolean(tradeId),
  })

  const lotsQuery = useQuery({
    queryKey: ['trade-lots', tradeId],
    queryFn: () => tradesApi.listCoinLots(tradeId),
    enabled: Boolean(tradeId) && tab === 'lots' && canException,
  })

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['trade', tradeId] })
    await queryClient.invalidateQueries({ queryKey: ['trades'] })
    await queryClient.invalidateQueries({ queryKey: ['trade-lots', tradeId] })
  }

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중이에요…
      </p>
    )
  }

  if (isError && error instanceof ApiError && error.statusCode === 404) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={tradeLabels.emptyNotFoundTitle}
          actionLabel="목록으로"
          onAction={() => navigate('/trades')}
        />
      </div>
    )
  }

  if (!trade) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={tradeLabels.emptyNotFoundTitle}
          actionLabel="목록으로"
          onAction={() => navigate('/trades')}
        />
      </div>
    )
  }

  const canLate = canException && trade.status === 'PAYMENT_TIMEOUT'
  const canUnpaid = canException && trade.status === 'PAYMENT_TIMEOUT'
  const canDispute =
    trade.status !== 'COMPLETED' &&
    trade.status !== 'CANCELLED' &&
    trade.status !== 'DISPUTED'

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/trades">← 거래 목록</BackLink>
      <PageHeader
        title={trade.tradeNumber}
        description={`${trade.buyer.name} ↔ ${trade.seller.name}`}
        actions={
          <div className="flex flex-wrap justify-end gap-2">
            {canLate ? (
              <Button size="sm" onClick={() => setAction('late')}>
                {tradeLabels.actionLate}
              </Button>
            ) : null}
            {canUnpaid ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setAction('unpaid')}
              >
                {tradeLabels.actionUnpaid}
              </Button>
            ) : null}
            {canDispute ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAction('dispute')}
              >
                {tradeLabels.actionDispute}
              </Button>
            ) : null}
          </div>
        }
      />
      <div className="mb-4">
        <Badge tone={tradeStatusTone(trade.status)}>
          {tradeStatusLabel(trade.status)}
        </Badge>
      </div>
      <Tabs
        items={[...TABS]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id }, { replace: true })}
        className="mb-4"
      />

      {tab === 'summary' ? (
        <div className="flex flex-col gap-6">
          <Section title="거래 정보">
            <Surface>
              <DefinitionList
                columns={2}
                items={[
                  { label: '거래번호', value: trade.tradeNumber },
                  {
                    label: '상태',
                    value: tradeStatusLabel(trade.status),
                  },
                  {
                    label: 'Coin',
                    value: formatCoinAmount(trade.coinAmount),
                  },
                  {
                    label: '입금액',
                    value: formatCoinAmount(trade.paymentAmount),
                  },
                  {
                    label: '입금 제한',
                    value: `${formatDateTime(trade.buyerPaymentDueAt)} (${formatSeconds(trade.buyerPaymentTimeoutSeconds)})`,
                  },
                  {
                    label: '판매자 확인 제한',
                    value: trade.sellerConfirmationDueAt
                      ? `${formatDateTime(trade.sellerConfirmationDueAt)} (${formatSeconds(trade.sellerConfirmationTimeoutSeconds)})`
                      : '—',
                  },
                  {
                    label: '입금 선언',
                    value: formatDateTime(trade.buyerReportedPaidAt),
                  },
                  {
                    label: '판매자 확인',
                    value: formatDateTime(trade.sellerConfirmedAt),
                  },
                  {
                    label: '생성',
                    value: formatDateTime(trade.createdAt),
                  },
                  {
                    label: '완료/취소',
                    value: formatDateTime(trade.completedAt ?? trade.cancelledAt),
                  },
                ]}
              />
            </Surface>
          </Section>
          <Section title="당사자">
            <Surface>
              <DefinitionList
                columns={2}
                items={[
                  {
                    label: '구매자',
                    value: (
                      <Link
                        className="text-brand hover:underline"
                        to={`/users/${trade.buyer.userId}`}
                      >
                        {trade.buyer.name} ({trade.buyer.loginId})
                      </Link>
                    ),
                  },
                  {
                    label: '판매자',
                    value: (
                      <Link
                        className="text-brand hover:underline"
                        to={`/users/${trade.seller.userId}`}
                      >
                        {trade.seller.name} ({trade.seller.loginId})
                      </Link>
                    ),
                  },
                  {
                    label: '구매 주문',
                    value: (
                      <Link
                        className="text-brand hover:underline"
                        to={`/orders/buy/${trade.buyOrder.id}`}
                      >
                        {trade.buyOrder.orderNumber}
                      </Link>
                    ),
                  },
                  {
                    label: '판매 주문',
                    value: (
                      <Link
                        className="text-brand hover:underline"
                        to={`/orders/sell/${trade.sellOrder.id}`}
                      >
                        {trade.sellOrder.orderNumber}
                      </Link>
                    ),
                  },
                ]}
              />
            </Surface>
          </Section>
          <Section title="판매자 입금 계좌">
            <DataNotice>
              거래 생성 시점 스냅샷이에요. 사용자의 현재 계좌와 다를 수 있어요.
            </DataNotice>
            <Surface>
              <DefinitionList
                columns={2}
                items={[
                  { label: '은행', value: trade.sellerBankAccount.bankName },
                  { label: '코드', value: trade.sellerBankAccount.bankCode },
                  {
                    label: '계좌',
                    value: trade.sellerBankAccount.accountNumber,
                  },
                  {
                    label: '예금주',
                    value: trade.sellerBankAccount.holderName,
                  },
                ]}
              />
            </Surface>
          </Section>
          {trade.dispute ? (
            <Section title="분쟁">
              <Surface>
                <DefinitionList
                  columns={2}
                  items={[
                    { label: '분쟁번호', value: trade.dispute.disputeNumber },
                    { label: '상태', value: trade.dispute.status },
                    { label: '사유 코드', value: trade.dispute.reasonCode },
                    {
                      label: '접수',
                      value: formatDateTime(trade.dispute.requestedAt),
                    },
                  ]}
                />
              </Surface>
            </Section>
          ) : null}
        </div>
      ) : null}

      {tab === 'events' ? (
        <Section title="거래 이벤트">
          <DataTable<AdminTradeEvent>
            rows={trade.events}
            rowKey={(r) => `${r.eventCode}-${r.createdAt}`}
            columns={[
              {
                key: 'code',
                header: '이벤트',
                render: (r) => tradeEventLabel(r.eventCode),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) =>
                  r.newStatus
                    ? `${r.previousStatus ?? '—'} → ${tradeStatusLabel(r.newStatus)}`
                    : '—',
              },
              {
                key: 'actor',
                header: '행위자',
                render: (r) => r.actorType,
              },
              {
                key: 'at',
                header: '시각',
                render: (r) => formatDateTime(r.createdAt),
              },
            ]}
          />
        </Section>
      ) : null}

      {tab === 'lots' ? (
        <Section title="배정 Coin Lot">
          {!canException ? (
            <EmptyState
              title="Coin Lot는 리더 또는 시스템 관리자만 볼 수 있어요"
              description="일반 관리자는 거래 요약만 확인할 수 있어요."
            />
          ) : lotsQuery.isLoading ? (
            <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
          ) : (
            <DataTable
              rows={lotsQuery.data ?? trade.coinLots}
              rowKey={(r) => r.coinLotId}
              columns={[
                {
                  key: 'lot',
                  header: 'Lot',
                  render: (r) => (
                    <span className="font-mono text-sm">{r.coinLotId}</span>
                  ),
                },
                {
                  key: 'alloc',
                  header: '배정',
                  render: (r) => formatCoinAmount(r.allocatedAmount),
                },
                {
                  key: 'trans',
                  header: '이전',
                  render: (r) => formatCoinAmount(r.transferredAmount),
                },
                {
                  key: 'ret',
                  header: '반환',
                  render: (r) => formatCoinAmount(r.returnedAmount),
                },
              ]}
            />
          )}
        </Section>
      ) : null}

      <TradeActionDrawer
        open={action !== null}
        kind={action}
        trade={trade}
        onClose={() => setAction(null)}
        onDone={refresh}
      />
    </div>
  )
}
