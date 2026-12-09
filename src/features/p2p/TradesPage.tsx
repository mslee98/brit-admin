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
  tradeLabels,
  tradeStatusLabel,
  tradeStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { TradeSidePanel } from '@/features/p2p/panels/TradeSidePanel'
import { tradesApi } from '@/shared/api/trades'
import { dateRangeToApi } from '@/shared/lib/dateRange'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { AdminTradeListItem, TradeStatus } from '@/shared/types/p2p'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

const PAGE_SIZE = 20

type TabId =
  | 'ALL'
  | 'WAITING_BUYER_PAYMENT'
  | 'WAITING_SELLER_CONFIRMATION'
  | 'TIMEOUT'
  | 'DISPUTED'
  | 'CLOSED'

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'ALL', label: tradeLabels.tabAll },
  { id: 'WAITING_BUYER_PAYMENT', label: tradeLabels.tabWaitingPayment },
  { id: 'WAITING_SELLER_CONFIRMATION', label: tradeLabels.tabWaitingSeller },
  { id: 'TIMEOUT', label: tradeLabels.tabTimeout },
  { id: 'DISPUTED', label: tradeLabels.tabDisputed },
  { id: 'CLOSED', label: tradeLabels.tabClosed },
]

/** `selected` = 패널로 연 거래 id — 탭·필터·페이지를 유지한다 */
const LIST_DEFAULTS = {
  tab: 'ALL',
  q: '',
  closed: 'COMPLETED',
  from: '',
  to: '',
  selected: '',
}

export function TradesPage() {
  const list = useListParams(LIST_DEFAULTS)
  const tab = list.values.tab as TabId
  const keyword = list.values.q
  const closedStatus = list.values.closed as 'COMPLETED' | 'CANCELLED'
  const range = { from: list.values.from, to: list.values.to }
  const page = list.page

  const { data, isLoading, isError, error, refetch, isPlaceholderData } =
    useQuery({
      queryKey: ['trades', tab, keyword, page, closedStatus, range.from, range.to],
      queryFn: () => {
        const common = {
          keyword: keyword || undefined,
          ...dateRangeToApi(range),
          page,
          size: PAGE_SIZE,
        }
        if (tab === 'TIMEOUT') {
          return tradesApi.listTimeouts(common)
        }
        let status: TradeStatus | undefined
        if (tab === 'CLOSED') status = closedStatus
        else if (tab !== 'ALL') status = tab
        return tradesApi.search({ ...common, status })
      },
      // 검색·페이지를 바꿔도 이전 표를 유지한 채 갱신한다 (깜빡임 방지)
      placeholderData: keepPreviousData,
    })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  function changeTab(id: string) {
    list.set({ tab: id })
  }

  const selection = useListSelection({
    rows,
    rowKey: (r) => r.id,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const { selected, selectedRow } = selection

  return (
    <ListDetailLayout
      panel={
        selected ? (
          <TradeSidePanel
            key={selected}
            tradeId={selected}
            row={selectedRow}
            onClose={selection.close}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader title={tradeLabels.pageTitle} />
        <Tabs items={TABS} value={tab} onChange={changeTab} className="mb-4" />
        <FilterBar
          onReset={() => list.set({ q: '', closed: 'COMPLETED', from: '', to: '' })}
        >
          <DateRangeFilter
            label="생성일"
            value={range}
            onChange={(next) => list.set(next)}
            className="w-full"
          />
          <SearchInput
            placeholder={tradeLabels.keywordPlaceholder}
            value={keyword}
            onSearch={(q) => list.set({ q })}
            className="max-w-sm"
          />
          {tab === 'CLOSED' ? (
            <Select
              value={closedStatus}
              onChange={(e) => list.set({ closed: e.target.value })}
            >
              <option value="COMPLETED">완료</option>
              <option value="CANCELLED">취소</option>
            </Select>
          ) : null}
        </FilterBar>
        {isLoading ? (
          <TableSkeleton />
        ) : isError ? (
          <ListError error={error} onRetry={() => void refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="해당하는 거래가 없어요" />
        ) : (
          <>
            <DataTable<AdminTradeListItem>
              rows={rows}
              rowKey={(r) => r.id}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(r.id)}
              stale={isPlaceholderData}
              columns={[
                {
                  key: 'trade',
                  header: tradeLabels.colTrade,
                  render: (r) => (
                    <span className="whitespace-nowrap font-semibold text-text">{r.tradeNumber}</span>
                  ),
                },
                {
                  key: 'buyer',
                  hideWhenNarrow: true,
                  header: tradeLabels.colBuyer,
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
                  key: 'seller',
                  hideWhenNarrow: true,
                  header: tradeLabels.colSeller,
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
                  key: 'amount',
                  header: tradeLabels.colAmount,
                  align: 'right',
                  render: (r) => (
                    <span className="tabular-nums">
                      {formatCoinAmount(r.coinAmount)}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  header: tradeLabels.colStatus,
                  render: (r) => (
                    <Badge tone={tradeStatusTone(r.status)}>
                      {tradeStatusLabel(r.status)}
                    </Badge>
                  ),
                },
                {
                  key: 'due',
                  header: tradeLabels.colDue,
                  render: (r) =>
                    formatDateTime(
                      r.sellerConfirmationDueAt ?? r.buyerPaymentDueAt,
                    ),
                },
                {
                  key: 'created',
                  hideWhenNarrow: true,
                  header: tradeLabels.colCreated,
                  render: (r) => formatDateTime(r.createdAt),
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={total}
              onPageChange={list.setPage}
            />
          </>
        )}
      </div>
    </ListDetailLayout>
  )
}
