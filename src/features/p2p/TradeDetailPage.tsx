import {
  ActionMenu,
  BackLink,
  Badge,
  BentoCell,
  BentoGrid,
  Button,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  MetricWidget,
  PageHeader,
  Tabs,
  WidgetCard,
} from '@/design-system'
import {
  disputeReasonLabel,
  disputeStatusLabel,
} from '@/features/inbox/disputeCopy'
import {
  TradeActionDrawer,
  type TradeActionKind,
} from '@/features/p2p/drawers/TradeActionDrawer'
import {
  formatSeconds,
  tradeActorTypeLabel,
  tradeEventLabel,
  tradeLabels,
  tradeStatusLabel,
  tradeStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import type { DisputeStatus } from '@/shared/types/disputes'
import { safeReturnPath } from '@/features/workbench/returnPath'
import { tradesApi } from '@/shared/api/trades'
import { ApiError } from '@/shared/api/types'
import { canManageTradeExceptions } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { AdminTradeEvent } from '@/shared/types/p2p'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Banknote, Coins, Clock3 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: tradeLabels.tabSummary },
  { id: 'events', label: tradeLabels.tabEvents },
  { id: 'lots', label: tradeLabels.tabLots },
] as const

type TabId = (typeof TABS)[number]['id']
type ActionKind = TradeActionKind

export function TradeDetailPage() {
  const { tradeId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const returnTo = safeReturnPath(searchParams.get('return'))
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
  const canResolve = canException && trade.status === 'DISPUTED'
  const hasActions = canLate || canUnpaid || canDispute || canResolve

  const menuItems = [
    ...(canLate
      ? [
          {
            id: 'late',
            label: tradeLabels.actionLate,
            onSelect: () => setAction('late'),
          },
        ]
      : []),
    ...(canDispute
      ? [
          {
            id: 'dispute',
            label: tradeLabels.actionDispute,
            onSelect: () => setAction('dispute'),
          },
        ]
      : []),
    ...(canResolve
      ? [
          {
            id: 'resume',
            label: tradeLabels.actionResume,
            onSelect: () => setAction('resume'),
          },
        ]
      : []),
    ...(canUnpaid
      ? [
          {
            id: 'unpaid',
            label: tradeLabels.actionUnpaid,
            onSelect: () => setAction('unpaid'),
            tone: 'danger' as const,
          },
        ]
      : []),
    ...(canResolve
      ? [
          {
            id: 'forceComplete',
            label: tradeLabels.actionForceComplete,
            onSelect: () => setAction('forceComplete'),
            tone: 'danger' as const,
          },
          {
            id: 'forceCancel',
            label: tradeLabels.actionForceCancel,
            onSelect: () => setAction('forceCancel'),
            tone: 'danger' as const,
          },
        ]
      : []),
  ]

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to={returnTo ?? '/trades'}>
        {returnTo ? '← 워크벤치로 돌아가기' : '← 거래 목록'}
      </BackLink>
      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{trade.tradeNumber}</span>
            <Badge tone={tradeStatusTone(trade.status)}>
              {tradeStatusLabel(trade.status)}
            </Badge>
          </span>
        }
        description={`${trade.buyer.name} ↔ ${trade.seller.name}`}
        actions={
          hasActions ? (
            <ActionMenu items={menuItems}>
              <Button variant="secondary" size="sm">
                예외 조치 ▾
              </Button>
            </ActionMenu>
          ) : null
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MetricWidget
          label="Coin"
          value={formatCoinAmount(trade.coinAmount)}
          icon={<Coins size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="입금액"
          value={`${formatCoinAmount(trade.paymentAmount)}원`}
          icon={<Banknote size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="입금 제한"
          value={formatSeconds(trade.buyerPaymentTimeoutSeconds)}
          icon={<Clock3 size={18} strokeWidth={1.75} />}
          hint={formatDateTime(trade.buyerPaymentDueAt)}
        />
      </div>

      <Tabs
        items={[...TABS]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id }, { replace: true })}
        className="mb-4"
      />

      {tab === 'summary' ? (
        <BentoGrid>
          <BentoCell span={8}>
            <WidgetCard title="거래 정보">
              <DefinitionList
                dense
                columns={2}
                items={[
                  { label: '거래번호', value: trade.tradeNumber },
                  {
                    label: '상태',
                    value: tradeStatusLabel(trade.status),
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
                    value: formatDateTime(
                      trade.completedAt ?? trade.cancelledAt,
                    ),
                  },
                ]}
              />
            </WidgetCard>
          </BentoCell>
          <BentoCell span={4}>
            <WidgetCard title="당사자" fill>
              <DefinitionList
                dense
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
            </WidgetCard>
          </BentoCell>
          <BentoCell span={trade.dispute ? 6 : 12}>
            <WidgetCard title="판매자 입금 계좌">
              <DataNotice className="mb-3">
                거래 생성 시점 스냅샷이에요. 사용자의 현재 계좌와 다를 수 있어요.
              </DataNotice>
              <DefinitionList
                dense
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
            </WidgetCard>
          </BentoCell>
          {trade.dispute ? (
            <BentoCell span={6}>
              <WidgetCard title="분쟁" fill>
                <DefinitionList
                  dense
                  items={[
                    {
                      label: '분쟁번호',
                      value: trade.dispute.disputeNumber,
                    },
                    {
                      label: '상태',
                      value: disputeStatusLabel(
                        trade.dispute.status as DisputeStatus,
                      ),
                    },
                    {
                      label: '사유',
                      value: disputeReasonLabel(trade.dispute.reasonCode),
                    },
                    {
                      label: '접수',
                      value: formatDateTime(trade.dispute.requestedAt),
                    },
                    {
                      label: '담당자',
                      value: trade.dispute.assignedAdminUserId
                        ? `담당 ${trade.dispute.assignedAdminUserId.slice(0, 8)}…`
                        : '미배정',
                    },
                  ]}
                />
              </WidgetCard>
            </BentoCell>
          ) : null}
        </BentoGrid>
      ) : null}

      {tab === 'events' ? (
        <WidgetCard title="거래 이벤트">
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
                    ? `${r.previousStatus ? tradeStatusLabel(r.previousStatus) : '—'} → ${tradeStatusLabel(r.newStatus)}`
                    : '—',
              },
              {
                key: 'actor',
                header: '행위자',
                render: (r) => tradeActorTypeLabel(r.actorType),
              },
              {
                key: 'at',
                header: '시각',
                render: (r) => formatDateTime(r.createdAt),
              },
            ]}
          />
        </WidgetCard>
      ) : null}

      {tab === 'lots' ? (
        <WidgetCard title="배정된 들어온 Coin">
          {!canException ? (
            <EmptyState
              title="들어온 Coin은 리더 또는 시스템 관리자만 볼 수 있어요"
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
                  header: '기록 ID',
                  render: (r) => (
                    <span className="font-mono text-sm">{r.coinLotId}</span>
                  ),
                },
                {
                  key: 'alloc',
                  header: '배정',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.allocatedAmount),
                },
                {
                  key: 'trans',
                  header: '이전',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.transferredAmount),
                },
                {
                  key: 'ret',
                  header: '반환',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.returnedAmount),
                },
              ]}
            />
          )}
        </WidgetCard>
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
