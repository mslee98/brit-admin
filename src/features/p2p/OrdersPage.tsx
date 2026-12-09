import {
  Badge,
  DataTable,
  DateRangeFilter,
  EmptyState,
  FilterBar,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  TableSkeleton,
  Tabs,
} from '@/design-system'
import {
  buyOrderStatusLabel,
  buyOrderStatusTone,
  orderLabels,
  sellOrderStatusLabel,
  sellOrderStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { OrderSidePanel } from '@/features/p2p/panels/OrderSidePanel'
import { ordersApi } from '@/shared/api/orders'
import { dateRangeToApi } from '@/shared/lib/dateRange'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBuyOrderListItem,
  AdminSellOrderListItem,
  BuyOrderStatus,
  SellOrderStatus,
} from '@/shared/types/p2p'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

const PAGE_SIZE = 20

type Side = 'buy' | 'sell'

const BUY_STATUSES: BuyOrderStatus[] = [
  'MATCHING',
  'REQUEST_PENDING',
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

/** `selected` = 현재 탭(구매/판매)에서 패널로 연 주문 id */
const LIST_DEFAULTS = {
  tab: 'buy',
  q: '',
  buyStatus: 'ALL',
  sellStatus: 'ALL',
  from: '',
  to: '',
  selected: '',
}

export function OrdersPage() {
  const list = useListParams(LIST_DEFAULTS)
  const side: Side = list.values.tab === 'sell' ? 'sell' : 'buy'
  const keyword = list.values.q
  const buyStatus = list.values.buyStatus as BuyOrderStatus | 'ALL'
  const sellStatus = list.values.sellStatus as SellOrderStatus | 'ALL'
  const range = { from: list.values.from, to: list.values.to }
  const page = list.page

  const buyQuery = useQuery({
    queryKey: ['buy-orders', keyword, buyStatus, page, range.from, range.to],
    queryFn: () =>
      ordersApi.searchBuyOrders({
        keyword: keyword || undefined,
        ...dateRangeToApi(range),
        status: buyStatus === 'ALL' ? undefined : buyStatus,
        page,
        size: PAGE_SIZE,
      }),
    enabled: side === 'buy',
    placeholderData: keepPreviousData,
  })
  const sellQuery = useQuery({
    queryKey: ['sell-orders', keyword, sellStatus, page, range.from, range.to],
    queryFn: () =>
      ordersApi.searchSellOrders({
        keyword: keyword || undefined,
        ...dateRangeToApi(range),
        status: sellStatus === 'ALL' ? undefined : sellStatus,
        page,
        size: PAGE_SIZE,
      }),
    enabled: side === 'sell',
    placeholderData: keepPreviousData,
  })

  function changeSide(id: string) {
    // 구매/판매 주문 id는 서로 다른 표라서 탭을 바꾸면 패널을 닫는다
    list.set({ tab: id, selected: '' })
  }

  const selection = useListSelection<{ id: string }>({
    rows: (side === 'buy' ? buyQuery.data?.items : sellQuery.data?.items) ?? [],
    rowKey: (r) => r.id,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const selected = selection.selected
  const panel = !selected ? null : side === 'buy' ? (
    <OrderSidePanel
      key={`buy-${selected}`}
      side="buy"
      orderId={selected}
      row={buyQuery.data?.items.find((r) => r.id === selected)}
      onClose={selection.close}
    />
  ) : (
    <OrderSidePanel
      key={`sell-${selected}`}
      side="sell"
      orderId={selected}
      row={sellQuery.data?.items.find((r) => r.id === selected)}
      onClose={selection.close}
    />
  )

  return (
    <ListDetailLayout panel={panel}>
      <div className="p-[var(--space-page)]">
        <PageHeader title={orderLabels.pageTitle} />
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
          onReset={() =>
            list.set({ q: '', buyStatus: 'ALL', sellStatus: 'ALL', from: '', to: '' })
          }
        >
          <DateRangeFilter
            label="생성일"
            value={range}
            onChange={(next) => list.set(next)}
            className="w-full"
          />
          <SearchInput
            placeholder={orderLabels.keywordPlaceholder}
            value={keyword}
            onSearch={(q) => list.set({ q })}
            className="max-w-sm"
          />
          {side === 'buy' ? (
            <Select
              value={buyStatus}
              onChange={(e) => list.set({ buyStatus: e.target.value })}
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
              onChange={(e) => list.set({ sellStatus: e.target.value })}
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
            <TableSkeleton />
          ) : buyQuery.isError ? (
            <ListError
              error={buyQuery.error}
              onRetry={() => void buyQuery.refetch()}
            />
          ) : (buyQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState title="해당하는 구매 주문이 없어요" />
          ) : (
            <>
              <DataTable<AdminBuyOrderListItem>
                rows={buyQuery.data?.items ?? []}
                stale={buyQuery.isPlaceholderData}
                rowKey={(r) => r.id}
                selectedKey={selected || undefined}
                keyboardNav
                onRowClick={(r) => selection.open(r.id)}
                columns={[
                  {
                    key: 'order',
                    header: '주문번호',
                    render: (r) => (
                      <span className="whitespace-nowrap font-semibold text-text">{r.orderNumber}</span>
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
                    align: 'right',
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
                    hideWhenNarrow: true,
                    header: '재매칭',
                    align: 'right',
                    render: (r) => r.rematchCount,
                  },
                  {
                    key: 'matched',
                    hideWhenNarrow: true,
                    header: '매칭',
                    render: (r) => formatDateTime(r.matchedAt),
                  },
                  {
                    key: 'created',
                    hideWhenNarrow: true,
                    header: '생성',
                    render: (r) => formatDateTime(r.createdAt),
                  },
                ]}
              />
              <Pagination
                page={page}
                size={PAGE_SIZE}
                total={buyQuery.data?.pagination.totalItems ?? 0}
                onPageChange={list.setPage}
              />
            </>
          )
        ) : sellQuery.isLoading ? (
          <TableSkeleton />
        ) : sellQuery.isError ? (
          <ListError
            error={sellQuery.error}
            onRetry={() => void sellQuery.refetch()}
          />
        ) : (sellQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState title="해당하는 판매 주문이 없어요" />
        ) : (
          <>
            <DataTable<AdminSellOrderListItem>
              rows={sellQuery.data?.items ?? []}
              stale={sellQuery.isPlaceholderData}
              rowKey={(r) => r.id}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(r.id)}
              columns={[
                {
                  key: 'order',
                  header: '주문번호',
                  render: (r) => (
                    <span className="whitespace-nowrap font-semibold text-text">{r.orderNumber}</span>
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
                  hideWhenNarrow: true,
                  header: '원래',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.originalCoinAmount),
                },
                {
                  key: 'remain',
                  header: '잔여',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.remainingCoinAmount),
                },
                {
                  key: 'reserved',
                  hideWhenNarrow: true,
                  header: '예약',
                  align: 'right',
                  render: (r) => formatCoinAmount(r.reservedCoinAmount),
                },
                {
                  key: 'done',
                  hideWhenNarrow: true,
                  header: '완료',
                  align: 'right',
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
                  hideWhenNarrow: true,
                  header: '생성',
                  render: (r) => formatDateTime(r.createdAt),
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={sellQuery.data?.pagination.totalItems ?? 0}
              onPageChange={list.setPage}
            />
          </>
        )}
      </div>
    </ListDetailLayout>
  )
}
