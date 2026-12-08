import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Pagination,
  WidgetCard,
} from '@/design-system'
import {
  coinLotStatusLabel,
  coinLotStatusTone,
  coinSourceTypeLabel,
} from '@/features/users/lib/coinCopy'
import { formatApiError } from '@/shared/api/types'
import { cn, formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinLotItem } from '@/shared/types/coin'

export type LotFilter = 'ALL' | 'HOLDING' | 'EXHAUSTED'

type Props = {
  lots: CoinLotItem[]
  totalItems: number
  page: number
  pageSize: number
  filter: LotFilter
  loading?: boolean
  error?: unknown
  onFilterChange: (filter: LotFilter) => void
  onPageChange: (page: number) => void
  onSelectLot: (lot: CoinLotItem) => void
}

function isHolding(status: string) {
  return status === 'AVAILABLE' || status === 'PARTIALLY_USED'
}

function isExhausted(status: string) {
  return status === 'FULLY_CONSUMED'
}

export function UserCoinLotsPanel({
  lots,
  totalItems,
  page,
  pageSize,
  filter,
  loading,
  error,
  onFilterChange,
  onPageChange,
  onSelectLot,
}: Props) {
  const filtered =
    filter === 'HOLDING'
      ? lots.filter((l) => isHolding(l.status))
      : filter === 'EXHAUSTED'
        ? lots.filter((l) => isExhausted(l.status))
        : lots

  const holdingCount = lots.filter((l) => isHolding(l.status)).length
  const exhaustedCount = lots.filter((l) => isExhausted(l.status)).length

  return (
    <WidgetCard
      title="들어온 Coin"
      description="어디서 들어왔고, 얼마나 남고, 얼마나 묶여 있는지 보여 줘요."
      action={
        <span className="text-sm text-text-secondary">
          총 {totalItems.toLocaleString('ko-KR')}건
        </span>
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {(
          [
            { id: 'ALL' as const, label: `전체 (${lots.length})` },
            { id: 'HOLDING' as const, label: `보유 (${holdingCount})` },
            { id: 'EXHAUSTED' as const, label: `소진 (${exhaustedCount})` },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => onFilterChange(chip.id)}
            className={cn(
              'rounded-ds-sm border px-2.5 py-1 text-sm transition-colors',
              filter === chip.id
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-border bg-surface text-text-secondary hover:border-border-strong',
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : error ? (
        <EmptyState
          title="들어온 Coin을 불러오지 못했어요"
          description={formatApiError(error)}
        />
      ) : (
        <>
          <DataTable
            framed={false}
            rows={filtered}
            rowKey={(r) => r.id}
            onRowClick={onSelectLot}
            empty={
              <EmptyState
                title="표시할 항목이 없어요"
                description={
                  filter === 'ALL'
                    ? '지급·구매 등으로 Coin이 생기면 여기에 쌓여요.'
                    : '이 필터에 해당하는 항목이 이 페이지에 없어요.'
                }
              />
            }
            columns={[
              {
                key: 'source',
                header: '출처',
                render: (r) => (
                  <div className="min-w-0">
                    <p className="font-medium text-text">
                      {coinSourceTypeLabel(r.sourceType)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-caption text-text-tertiary">
                        {formatDateTime(r.createdAt)}
                      </span>
                      <Badge tone={r.sellable ? 'brand' : 'neutral'}>
                        {r.sellable ? '판매 가능' : '판매 불가'}
                      </Badge>
                    </div>
                  </div>
                ),
              },
              {
                key: 'original',
                header: '최초 지급',
                align: 'right',
                className: 'tabular-nums',
                render: (r) => formatCoinAmount(r.originalAmount),
              },
              {
                key: 'consumed',
                header: '사용·소진',
                align: 'right',
                className: 'tabular-nums',
                render: (r) => formatCoinAmount(r.consumedAmount),
              },
              {
                key: 'remaining',
                header: '잔여',
                align: 'right',
                className: 'tabular-nums',
                render: (r) => formatCoinAmount(r.remainingAmount),
              },
              {
                key: 'locked',
                header: '잠금',
                align: 'right',
                className: 'tabular-nums',
                render: (r) => formatCoinAmount(r.lockedAmount),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) => (
                  <Badge tone={coinLotStatusTone(r.status)}>
                    {coinLotStatusLabel(r.status)}
                  </Badge>
                ),
              },
              {
                key: 'detail',
                header: '',
                render: (r) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelectLot(r)
                    }}
                  >
                    상세
                  </Button>
                ),
              },
            ]}
          />
          <Pagination
            page={page}
            size={pageSize}
            total={totalItems}
            onPageChange={onPageChange}
          />
        </>
      )}
    </WidgetCard>
  )
}
