import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  Select,
} from '@/design-system'
import {
  COIN_PURCHASE_STATUS_LABEL,
  COIN_PURCHASE_STATUS_TONE,
} from '@/features/coins/lib/purchaseDisplay'
import { CoinPurchaseSidePanel } from '@/features/coins/panels/CoinPurchaseSidePanel'
import { coinsApi } from '@/shared/api/coins'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinPurchase, CoinPurchaseStatus } from '@/shared/types/coin'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

const PAGE_SIZE = 20

type StatusFilter = 'ALL' | CoinPurchaseStatus

/** `selected` = 패널로 연 충전 요청 id — 필터·페이지를 유지한다 */
const LIST_DEFAULTS = { status: 'PENDING', userId: '', selected: '' }

export function CoinPurchasesPage() {
  const list = useListParams(LIST_DEFAULTS)
  const status = list.values.status as StatusFilter
  const userId = list.values.userId
  const page = list.page

  const query = useQuery({
    queryKey: ['coin-purchases', status, userId, page],
    queryFn: () =>
      coinsApi.listPurchases({
        status: status === 'ALL' ? undefined : status,
        userId: userId || undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  })

  const rows = query.data?.items ?? []
  const total = query.data?.pagination.totalItems ?? 0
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
          <CoinPurchaseSidePanel
            key={selected}
            purchase={selectedRow}
            onClose={selection.close}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader title="충전" />
        <FilterBar onReset={() => list.set({ status: 'PENDING', userId: '' })}>
          <Select
            value={status}
            onChange={(event) => list.set({ status: event.target.value })}
          >
            <option value="PENDING">대기</option>
            <option value="COMPLETED">완료</option>
            <option value="CANCELLED">취소</option>
            <option value="ALL">전체</option>
          </Select>
          {userId ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => list.set({ userId: '' })}
            >
              사용자 필터 해제
            </Button>
          ) : null}
        </FilterBar>
        {query.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : query.isError ? (
          <ListError error={query.error} onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="충전 요청이 없어요"
            description="사용자 상세에서 충전 요청을 만들 수 있어요."
          />
        ) : (
          <>
            <DataTable<CoinPurchase>
              rows={rows}
              stale={query.isPlaceholderData}
              rowKey={(row) => row.id}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(row) => selection.open(row.id)}
              columns={[
                {
                  key: 'user',
                  header: '사용자',
                  render: (row) => (
                    <span>
                      <span className="font-semibold text-text">
                        {row.name || row.loginId || '사용자'}
                      </span>
                      {row.loginId ? (
                        <span className="ml-2 text-text-tertiary">
                          {row.loginId}
                        </span>
                      ) : null}
                    </span>
                  ),
                },
                {
                  key: 'amount',
                  header: '금액',
                  align: 'right',
                  render: (row) => `${formatCoinAmount(row.amount)} Coin`,
                },
                {
                  key: 'status',
                  header: '상태',
                  render: (row) => (
                    <Badge tone={COIN_PURCHASE_STATUS_TONE[row.status]}>
                      {COIN_PURCHASE_STATUS_LABEL[row.status]}
                    </Badge>
                  ),
                },
                {
                  key: 'createdAt',
                  header: '요청 시각',
                  render: (row) => formatDateTime(row.createdAt),
                },
                {
                  key: 'completedAt',
                  header: '완료 시각',
                  render: (row) => formatDateTime(row.completedAt),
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
