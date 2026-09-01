import {
  Badge,
  DataNotice,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  LinkCell,
  PageHeader,
  Pagination,
  Select,
  Tabs,
} from '@/design-system'
import {
  buyOrderStatusLabel,
  buyOrderStatusTone,
  orderLabels,
  sellOrderStatusLabel,
  sellOrderStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { ordersApi } from '@/shared/api/orders'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBuyOrderListItem,
  AdminSellOrderListItem,
  BuyOrderStatus,
  SellOrderStatus,
} from '@/shared/types/p2p'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

const PAGE_SIZE = 20

type Side = 'buy' | 'sell'

const BUY_STATUSES: BuyOrderStatus[] = [
  'MATCHING',
  'MATCHED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
]

const SELL_STATUSES: SellOrderStatus[] = [
  'OPEN',
  'PARTIALLY_MATCHED',
  'FULLY_RESERVED',
  'COMPLETED',
  'CANCELLED',
]

export function OrdersPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const side: Side = searchParams.get('tab') === 'sell' ? 'sell' : 'buy'
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [buyStatus, setBuyStatus] = useState<BuyOrderStatus | 'ALL'>('ALL')
  const [sellStatus, setSellStatus] = useState<SellOrderStatus | 'ALL'>('ALL')

  const buyQuery = useQuery({
    queryKey: ['buy-orders', keyword, buyStatus, page],
    queryFn: () =>
      ordersApi.searchBuyOrders({
        keyword,
        status: buyStatus === 'ALL' ? undefined : buyStatus,
        page,
        size: PAGE_SIZE,
      }),
    enabled: side === 'buy',
  })

  const sellQuery = useQuery({
    queryKey: ['sell-orders', keyword, sellStatus, page],
    queryFn: () =>
      ordersApi.searchSellOrders({
        keyword,
        status: sellStatus === 'ALL' ? undefined : sellStatus,
        page,
        size: PAGE_SIZE,
      }),
    enabled: side === 'sell',
  })

  function changeSide(id: string) {
    setSearchParams({ tab: id }, { replace: true })
    setPage(1)
  }

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={orderLabels.pageTitle}
        description={orderLabels.pageDescription}
      />
      <DataNotice>
        주문 금액과 상태는 관리자가 직접 수정할 수 없어요. 매칭 시도 이력은 주문
        상세에서 확인할 수 있어요.
      </DataNotice>
      <Tabs
        items={[
          { id: 'buy', label: orderLabels.tabBuy },
          { id: 'sell', label: orderLabels.tabSell },
        ]}
        value={side}
        onChange={changeSide}
        className="mb-4"
      />
      <FilterBar
        onReset={() => {
          setKeyword('')
          setBuyStatus('ALL')
          setSellStatus('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder={orderLabels.keywordPlaceholder}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          className="max-w-sm"
        />
        {side === 'buy' ? (
          <Select
            value={buyStatus}
            onChange={(e) => {
              setBuyStatus(e.target.value as BuyOrderStatus | 'ALL')
              setPage(1)
            }}
          >
            <option value="ALL">상태 전체</option>
            {BUY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {buyOrderStatusLabel(status)}
              </option>
            ))}
          </Select>
        ) : (
          <Select
            value={sellStatus}
            onChange={(e) => {
              setSellStatus(e.target.value as SellOrderStatus | 'ALL')
              setPage(1)
            }}
          >
            <option value="ALL">상태 전체</option>
            {SELL_STATUSES.map((status) => (
              <option key={status} value={status}>
                {sellOrderStatusLabel(status)}
              </option>
            ))}
          </Select>
        )}
      </FilterBar>

      {side === 'buy' ? (
        buyQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (buyQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState title="해당하는 구매 주문이 없어요" />
        ) : (
          <>
            <DataTable<AdminBuyOrderListItem>
              rows={buyQuery.data?.items ?? []}
              rowKey={(r) => r.id}
              onRowClick={(r) => navigate(`/orders/buy/${r.id}`)}
              columns={[
                {
                  key: 'order',
                  header: '주문번호',
                  render: (r) => (
                    <LinkCell to={`/orders/buy/${r.id}`}>
                      <span className="font-medium">{r.orderNumber}</span>
                    </LinkCell>
                  ),
                },
                {
                  key: 'buyer',
                  header: '구매자',
                  render: (r) => (
                    <span>
                      {r.buyer.name}
                      <span className="ml-1 text-text-tertiary">
                        {r.buyer.loginId}
                      </span>
                    </span>
                  ),
                },
                {
                  key: 'amount',
                  header: '금액',
                  render: (r) => formatCoinAmount(r.coinAmount),
                },
                {
                  key: 'status',
                  header: '상태',
                  render: (r) => (
                    <Badge tone={buyOrderStatusTone(r.status)}>
                      {buyOrderStatusLabel(r.status)}
                    </Badge>
                  ),
                },
                {
                  key: 'rematch',
                  header: '재매칭',
                  render: (r) => r.rematchCount,
                },
                {
                  key: 'matched',
                  header: '매칭',
                  render: (r) => formatDateTime(r.matchedAt),
                },
                {
                  key: 'created',
                  header: '생성',
                  render: (r) => formatDateTime(r.createdAt),
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={buyQuery.data?.pagination.totalItems ?? 0}
              onPageChange={setPage}
            />
          </>
        )
      ) : sellQuery.isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (sellQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState title="해당하는 판매 주문이 없어요" />
      ) : (
        <>
          <DataTable<AdminSellOrderListItem>
            rows={sellQuery.data?.items ?? []}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/orders/sell/${r.id}`)}
            columns={[
              {
                key: 'order',
                header: '주문번호',
                render: (r) => (
                  <LinkCell to={`/orders/sell/${r.id}`}>
                    <span className="font-medium">{r.orderNumber}</span>
                  </LinkCell>
                ),
              },
              {
                key: 'seller',
                header: '판매자',
                render: (r) => (
                  <span>
                    {r.seller.name}
                    <span className="ml-1 text-text-tertiary">
                      {r.seller.loginId}
                    </span>
                  </span>
                ),
              },
              {
                key: 'original',
                header: '원래',
                render: (r) => formatCoinAmount(r.originalCoinAmount),
              },
              {
                key: 'remain',
                header: '잔여',
                render: (r) => formatCoinAmount(r.remainingCoinAmount),
              },
              {
                key: 'reserved',
                header: '예약',
                render: (r) => formatCoinAmount(r.reservedCoinAmount),
              },
              {
                key: 'done',
                header: '완료',
                render: (r) => formatCoinAmount(r.completedCoinAmount),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) => (
                  <Badge tone={sellOrderStatusTone(r.status)}>
                    {sellOrderStatusLabel(r.status)}
                  </Badge>
                ),
              },
              {
                key: 'created',
                header: '생성',
                render: (r) => formatDateTime(r.createdAt),
              },
            ]}
          />
          <Pagination
            page={page}
            size={PAGE_SIZE}
            total={sellQuery.data?.pagination.totalItems ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
