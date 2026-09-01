import {
  Badge,
  DataTable,
  DataNotice,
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
  tradeLabels,
  tradeStatusLabel,
  tradeStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { tradesApi } from '@/shared/api/trades'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { AdminTradeListItem, TradeStatus } from '@/shared/types/p2p'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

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

export function TradesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'ALL'
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [closedStatus, setClosedStatus] = useState<'COMPLETED' | 'CANCELLED'>(
    'COMPLETED',
  )

  const { data, isLoading } = useQuery({
    queryKey: ['trades', tab, keyword, page, closedStatus],
    queryFn: () => {
      const common = { keyword, page, size: PAGE_SIZE }
      if (tab === 'TIMEOUT') {
        return tradesApi.listTimeouts(common)
      }
      let status: TradeStatus | undefined
      if (tab === 'CLOSED') status = closedStatus
      else if (tab !== 'ALL') status = tab
      return tradesApi.search({ ...common, status })
    },
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  function changeTab(id: string) {
    setSearchParams({ tab: id }, { replace: true })
    setPage(1)
  }

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={tradeLabels.pageTitle}
        description={tradeLabels.pageDescription}
      />
      <DataNotice>
        관리자는 거래를 직접 만들지 않아요. 매칭 결과를 확인하고 입금 지연 같은
        예외만 처리해요.
      </DataNotice>
      <Tabs items={TABS} value={tab} onChange={changeTab} className="mb-4" />
      <FilterBar
        onReset={() => {
          setKeyword('')
          setPage(1)
        }}
      >
        <Input
          placeholder={tradeLabels.keywordPlaceholder}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          className="max-w-sm"
        />
        {tab === 'CLOSED' ? (
          <Select
            value={closedStatus}
            onChange={(e) => {
              setClosedStatus(e.target.value as 'COMPLETED' | 'CANCELLED')
              setPage(1)
            }}
          >
            <option value="COMPLETED">완료</option>
            <option value="CANCELLED">취소</option>
          </Select>
        ) : null}
      </FilterBar>
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : rows.length === 0 ? (
        <EmptyState title="해당하는 거래가 없어요" />
      ) : (
        <>
          <DataTable<AdminTradeListItem>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/trades/${r.id}`)}
            columns={[
              {
                key: 'trade',
                header: tradeLabels.colTrade,
                render: (r) => (
                  <LinkCell to={`/trades/${r.id}`}>
                    <span className="font-medium">{r.tradeNumber}</span>
                  </LinkCell>
                ),
              },
              {
                key: 'buyer',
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
                header: tradeLabels.colCreated,
                render: (r) => formatDateTime(r.createdAt),
              },
            ]}
          />
          <Pagination
            page={page}
            size={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
