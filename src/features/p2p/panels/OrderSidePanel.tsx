import {
  Amount,
  Badge,
  DefinitionList,
  LinkCell,
  PanelLoadState,
  PanelSection,
  SidePanel,
} from '@/design-system'
import {
  buyOrderStatusLabel,
  buyOrderStatusTone,
  formatSplitRatio,
  matchingAttemptResultLabel,
  sellOrderStatusLabel,
  sellOrderStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { ordersApi } from '@/shared/api/orders'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBuyOrderListItem,
  AdminMatchingAttempt,
  AdminSellOrderListItem,
} from '@/shared/types/p2p'
import { useQuery } from '@tanstack/react-query'

const RECENT_ATTEMPTS = 3

type Props =
  | { side: 'buy'; orderId: string; row?: AdminBuyOrderListItem; onClose: () => void }
  | { side: 'sell'; orderId: string; row?: AdminSellOrderListItem; onClose: () => void }

/**
 * 주문 목록 옆 패널 — 조회 전용 (주문에는 운영 조치가 없다).
 * 수량 흐름 + 최근 매칭 시도 3건. 전체 시도·묶인 Coin은 ↗ 상세.
 */
export function OrderSidePanel(props: Props) {
  return props.side === 'buy' ? (
    <BuyOrderPanel orderId={props.orderId} row={props.row} onClose={props.onClose} />
  ) : (
    <SellOrderPanel orderId={props.orderId} row={props.row} onClose={props.onClose} />
  )
}

function BuyOrderPanel({
  orderId,
  row,
  onClose,
}: {
  orderId: string
  row?: AdminBuyOrderListItem
  onClose: () => void
}) {
  const query = useQuery({
    queryKey: ['buy-order', orderId],
    queryFn: () => ordersApi.getBuyOrder(orderId),
  })
  const order = query.data
  const status = order?.status ?? row?.status
  const frame = {
    label: '구매 주문',
    eyebrow: '구매 주문',
    title: order?.orderNumber ?? row?.orderNumber ?? '불러오는 중이에요…',
    meta: status ? (
      <Badge tone={buyOrderStatusTone(status)}>{buyOrderStatusLabel(status)}</Badge>
    ) : null,
    onClose,
    expandTo: `/orders/buy/${orderId}`,
    footerHint: <span>주문은 조회만 할 수 있어요.</span>,
  }

  if (!order) {
    return (
      <SidePanel {...frame}>
        <PanelLoadState
          error={query.isError ? query.error : null}
          errorTitle="주문을 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </SidePanel>
    )
  }

  return (
    <SidePanel {...frame}>
      <div className="flex flex-col gap-5">
        <Amount value={order.coinAmount} unit="Coin" size="display" />
        <PanelSection title="매칭">
          <DefinitionList
            dense
            items={[
              { label: '재매칭', value: `${order.rematchCount}회` },
              { label: '다음 매칭', value: formatDateTime(order.nextMatchableAt) },
              { label: '매칭', value: formatDateTime(order.matchedAt) },
              { label: '생성', value: formatDateTime(order.createdAt) },
              {
                label: '완료/취소',
                value: formatDateTime(order.completedAt ?? order.cancelledAt),
              },
            ]}
          />
        </PanelSection>
        <PanelSection title="구매자">
          <LinkCell to={`/users/${order.buyer.userId}`}>
            {order.buyer.name} ({order.buyer.loginId})
          </LinkCell>
        </PanelSection>
        <RecentAttempts attempts={order.matchingAttempts ?? []} />
      </div>
    </SidePanel>
  )
}

function SellOrderPanel({
  orderId,
  row,
  onClose,
}: {
  orderId: string
  row?: AdminSellOrderListItem
  onClose: () => void
}) {
  const query = useQuery({
    queryKey: ['sell-order', orderId],
    queryFn: () => ordersApi.getSellOrder(orderId),
  })
  const order = query.data
  const status = order?.status ?? row?.status
  const frame = {
    label: '판매 주문',
    eyebrow: '판매 주문',
    title: order?.orderNumber ?? row?.orderNumber ?? '불러오는 중이에요…',
    meta: status ? (
      <Badge tone={sellOrderStatusTone(status)}>{sellOrderStatusLabel(status)}</Badge>
    ) : null,
    onClose,
    expandTo: `/orders/sell/${orderId}`,
    footerHint: <span>주문은 조회만 할 수 있어요.</span>,
  }

  if (!order) {
    return (
      <SidePanel {...frame}>
        <PanelLoadState
          error={query.isError ? query.error : null}
          errorTitle="주문을 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </SidePanel>
    )
  }

  return (
    <SidePanel {...frame}>
      <div className="flex flex-col gap-5">
        <Amount value={order.originalCoinAmount} unit="Coin" size="display" />
        <PanelSection title="수량">
          <DefinitionList
            dense
            columns={2}
            items={[
              { label: '잔여', value: formatCoinAmount(order.remainingCoinAmount) },
              { label: '예약', value: formatCoinAmount(order.reservedCoinAmount) },
              { label: '완료', value: formatCoinAmount(order.completedCoinAmount) },
              { label: '최소 거래', value: formatCoinAmount(order.minimumTradeAmount) },
              {
                label: '분할 비율',
                value: formatSplitRatio(order.minSplitRatioBpsSnapshot),
              },
            ]}
          />
        </PanelSection>
        <PanelSection title="판매자·기간">
          <DefinitionList
            dense
            items={[
              {
                label: '판매자',
                value: (
                  <LinkCell to={`/users/${order.seller.userId}`}>
                    {order.seller.name} ({order.seller.loginId})
                  </LinkCell>
                ),
              },
              { label: '생성', value: formatDateTime(order.createdAt) },
              {
                label: '완료/취소',
                value: formatDateTime(order.completedAt ?? order.cancelledAt),
              },
            ]}
          />
        </PanelSection>
        <RecentAttempts attempts={order.matchingAttempts ?? []} />
      </div>
    </SidePanel>
  )
}

function RecentAttempts({ attempts }: { attempts: AdminMatchingAttempt[] }) {
  const recent = [...attempts]
    .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt))
    .slice(0, RECENT_ATTEMPTS)
  return (
    <PanelSection
      title={`매칭 시도 ${attempts.length}회`}
      aside={attempts.length > RECENT_ATTEMPTS ? '전체는 상세 ↗' : null}
    >
      {recent.length === 0 ? (
        <p className="text-sm text-text-tertiary">매칭 시도 이력이 없어요.</p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border">
          {recent.map((a) => (
            <li
              key={a.id}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <span className="text-text">{matchingAttemptResultLabel(a.result)}</span>
              <span className="flex items-center gap-3">
                {a.tradeId ? (
                  <LinkCell to={`/trades/${a.tradeId}`}>거래</LinkCell>
                ) : null}
                <span className="text-text-tertiary">{formatDateTime(a.attemptedAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </PanelSection>
  )
}
