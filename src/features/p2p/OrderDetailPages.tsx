import {
  BackLink,
  Badge,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  PageHeader,
  Section,
  Surface,
  Tabs,
} from '@/design-system'
import {
  buyOrderStatusLabel,
  buyOrderStatusTone,
  formatSplitRatio,
  matchingAttemptResultLabel,
  orderLabels,
  sellOrderStatusLabel,
  sellOrderStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { ordersApi } from '@/shared/api/orders'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { AdminMatchingAttempt } from '@/shared/types/p2p'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

export function BuyOrderDetailPage() {
  const { orderId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') || 'summary'

  const { data: order, isLoading } = useQuery({
    queryKey: ['buy-order', orderId],
    queryFn: () => ordersApi.getBuyOrder(orderId),
    enabled: Boolean(orderId),
  })

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중이에요…
      </p>
    )
  }

  if (!order) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={orderLabels.emptyBuyNotFound}
          actionLabel="목록으로"
          onAction={() => navigate('/orders')}
        />
      </div>
    )
  }

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/orders?tab=buy">← 주문 목록</BackLink>
      <PageHeader
        title={order.orderNumber}
        description={`${order.buyer.name} (${order.buyer.loginId})`}
      />
      <div className="mb-4">
        <Badge tone={buyOrderStatusTone(order.status)}>
          {buyOrderStatusLabel(order.status)}
        </Badge>
      </div>
      <Tabs
        items={[
          { id: 'summary', label: '요약' },
          {
            id: 'attempts',
            label: '매칭 시도',
            count: order.matchingAttempts?.length,
          },
        ]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id }, { replace: true })}
        className="mb-4"
      />
      {tab === 'summary' ? (
        <Section title="구매 주문">
          <Surface>
            <DefinitionList
              columns={2}
              items={[
                { label: '주문번호', value: order.orderNumber },
                {
                  label: '구매자',
                  value: (
                    <Link
                      className="text-brand hover:underline"
                      to={`/users/${order.buyer.userId}`}
                    >
                      {order.buyer.name} ({order.buyer.loginId})
                    </Link>
                  ),
                },
                { label: '금액', value: formatCoinAmount(order.coinAmount) },
                { label: '재매칭 횟수', value: String(order.rematchCount) },
                {
                  label: '다음 매칭',
                  value: formatDateTime(order.nextMatchableAt),
                },
                { label: '매칭', value: formatDateTime(order.matchedAt) },
                { label: '생성', value: formatDateTime(order.createdAt) },
                {
                  label: '완료/취소',
                  value: formatDateTime(order.completedAt ?? order.cancelledAt),
                },
              ]}
            />
          </Surface>
        </Section>
      ) : (
        <MatchingAttemptsTable rows={order.matchingAttempts ?? []} />
      )}
    </div>
  )
}

export function SellOrderDetailPage() {
  const { orderId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') || 'summary'

  const { data: order, isLoading } = useQuery({
    queryKey: ['sell-order', orderId],
    queryFn: () => ordersApi.getSellOrder(orderId),
    enabled: Boolean(orderId),
  })

  const lotsQuery = useQuery({
    queryKey: ['sell-order-lots', orderId],
    queryFn: () => ordersApi.getSellOrderCoinLots(orderId),
    enabled: Boolean(orderId) && tab === 'lots',
  })

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중이에요…
      </p>
    )
  }

  if (!order) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={orderLabels.emptySellNotFound}
          actionLabel="목록으로"
          onAction={() => navigate('/orders?tab=sell')}
        />
      </div>
    )
  }

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/orders?tab=sell">← 주문 목록</BackLink>
      <PageHeader
        title={order.orderNumber}
        description={`${order.seller.name} (${order.seller.loginId})`}
      />
      <div className="mb-4">
        <Badge tone={sellOrderStatusTone(order.status)}>
          {sellOrderStatusLabel(order.status)}
        </Badge>
      </div>
      <Tabs
        items={[
          { id: 'summary', label: '요약' },
          { id: 'lots', label: '묶인 Coin' },
          {
            id: 'attempts',
            label: '매칭 시도',
            count: order.matchingAttempts?.length,
          },
        ]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id }, { replace: true })}
        className="mb-4"
      />
      {tab === 'summary' ? (
        <Section title="판매 주문">
          <Surface>
            <DefinitionList
              columns={2}
              items={[
                { label: '주문번호', value: order.orderNumber },
                {
                  label: '판매자',
                  value: (
                    <Link
                      className="text-brand hover:underline"
                      to={`/users/${order.seller.userId}`}
                    >
                      {order.seller.name} ({order.seller.loginId})
                    </Link>
                  ),
                },
                {
                  label: '원래 금액',
                  value: formatCoinAmount(order.originalCoinAmount),
                },
                {
                  label: '잔여',
                  value: formatCoinAmount(order.remainingCoinAmount),
                },
                {
                  label: '예약',
                  value: formatCoinAmount(order.reservedCoinAmount),
                },
                {
                  label: '완료',
                  value: formatCoinAmount(order.completedCoinAmount),
                },
                {
                  label: '최소 거래',
                  value: formatCoinAmount(order.minimumTradeAmount),
                },
                {
                  label: '분할 비율',
                  value: formatSplitRatio(order.minSplitRatioBpsSnapshot),
                },
                { label: '생성', value: formatDateTime(order.createdAt) },
                {
                  label: '완료/취소',
                  value: formatDateTime(order.completedAt ?? order.cancelledAt),
                },
              ]}
            />
          </Surface>
        </Section>
      ) : null}
      {tab === 'lots' ? (
        <Section title="판매 주문에 묶인 Coin">
          {lotsQuery.isLoading ? (
            <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
          ) : (
            <DataTable
              rows={lotsQuery.data ?? []}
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
                  key: 'src',
                  header: '출처',
                  render: (r) => r.sourceType ?? '—',
                },
                {
                  key: 'locked',
                  header: '잠금',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.lockedAmount),
                },
                {
                  key: 'consumed',
                  header: '사용',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.consumedAmount),
                },
                {
                  key: 'released',
                  header: '해제',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.releasedAmount),
                },
              ]}
            />
          )}
        </Section>
      ) : null}
      {tab === 'attempts' ? (
        <MatchingAttemptsTable rows={order.matchingAttempts ?? []} />
      ) : null}
    </div>
  )
}

function MatchingAttemptsTable({ rows }: { rows: AdminMatchingAttempt[] }) {
  if (rows.length === 0) {
    return <EmptyState title="매칭 시도 이력이 없어요" />
  }
  return (
    <Section title="매칭 시도">
      <DataNotice>
        별도 메뉴가 아니라 주문 상세의 운영 정보로 제공해요.
      </DataNotice>
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          {
            key: 'result',
            header: '결과',
            render: (r) => matchingAttemptResultLabel(r.result),
          },
          {
            key: 'reason',
            header: '사유',
            render: (r) => r.reasonCode ?? '—',
          },
          {
            key: 'sell',
            header: '판매 주문',
            render: (r) =>
              r.sellOrderId ? (
                <Link
                  className="text-brand hover:underline"
                  to={`/orders/sell/${r.sellOrderId}`}
                >
                  {r.sellOrderId.slice(0, 8)}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            key: 'trade',
            header: '거래',
            render: (r) =>
              r.tradeId ? (
                <Link
                  className="text-brand hover:underline"
                  to={`/trades/${r.tradeId}`}
                >
                  {r.tradeId.slice(0, 8)}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            key: 'at',
            header: '시각',
            render: (r) => formatDateTime(r.attemptedAt),
          },
        ]}
      />
    </Section>
  )
}
