import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Input,
  Pagination,
  Select,
  WidgetCard,
} from '@/design-system'
import {
  coinBalanceTypeLabel,
  coinLedgerTypeLabel,
  coinReferenceLabel,
  isCoinLockLedgerType,
} from '@/features/users/lib/coinCopy'
import { formatApiError } from '@/shared/api/types'
import { cn, formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinHistoryItem } from '@/shared/types/coin'

type Props = {
  entries: CoinHistoryItem[]
  totalItems: number
  page: number
  pageSize: number
  keyword: string
  typeFilter: string
  balanceFilter: string
  loading?: boolean
  error?: unknown
  onKeywordChange: (value: string) => void
  onTypeFilterChange: (value: string) => void
  onBalanceFilterChange: (value: string) => void
  onPageChange: (page: number) => void
  onSelectEntry: (entry: CoinHistoryItem) => void
}

function matchesKeyword(entry: CoinHistoryItem, keyword: string): boolean {
  const q = keyword.trim().toLowerCase()
  if (!q) return true
  const hay = [
    entry.id,
    entry.type,
    entry.reference?.id ?? '',
    entry.reference?.type ?? '',
    coinLedgerTypeLabel(entry.type),
  ]
    .join(' ')
    .toLowerCase()
  return hay.includes(q)
}

export function UserCoinLedgerPanel({
  entries,
  totalItems,
  page,
  pageSize,
  keyword,
  typeFilter,
  balanceFilter,
  loading,
  error,
  onKeywordChange,
  onTypeFilterChange,
  onBalanceFilterChange,
  onPageChange,
  onSelectEntry,
}: Props) {
  const filtered = entries.filter((entry) => {
    if (!matchesKeyword(entry, keyword)) return false
    if (typeFilter === 'LOCK') {
      if (!isCoinLockLedgerType(entry.type)) return false
    } else if (typeFilter === 'CREDIT') {
      if (entry.direction !== 'IN' || isCoinLockLedgerType(entry.type)) {
        return false
      }
    } else if (typeFilter === 'DEBIT') {
      if (entry.direction !== 'OUT' || isCoinLockLedgerType(entry.type)) {
        return false
      }
    }
    if (balanceFilter !== 'ALL' && entry.balanceType !== balanceFilter) {
      return false
    }
    return true
  })

  return (
    <WidgetCard
      title="Coin 내역"
      description="지급·사용·잠금·해제처럼 잔액이 바뀐 이유를 시간순으로 보여 줘요."
    >
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Input
          className="sm:min-w-[14rem] sm:flex-1"
          value={keyword}
          placeholder="거래·참조번호, 유형 검색"
          onChange={(e) => onKeywordChange(e.target.value)}
        />
        <Select
          className="sm:w-40"
          value={typeFilter}
          onChange={(e) => onTypeFilterChange(e.target.value)}
        >
          <option value="ALL">유형 전체</option>
          <option value="CREDIT">지급·입금</option>
          <option value="DEBIT">사용·출금</option>
          <option value="LOCK">잠금·해제</option>
        </Select>
        <Select
          className="sm:w-40"
          value={balanceFilter}
          onChange={(e) => onBalanceFilterChange(e.target.value)}
        >
          <option value="ALL">잔액 구분 전체</option>
          <option value="SELLABLE">판매 가능</option>
          <option value="NON_SELLABLE">판매 불가</option>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : error ? (
        <EmptyState
          title="내역을 불러오지 못했어요"
          description={formatApiError(error)}
        />
      ) : (
        <>
          <DataTable
            framed={false}
            rows={filtered}
            rowKey={(r) => r.id}
            onRowClick={onSelectEntry}
            empty={
              <EmptyState
                title="내역이 없어요"
                description="잔액이 바뀌면 지급·사용·잠금 기록이 여기에 쌓여요."
              />
            }
            columns={[
              {
                key: 'at',
                header: '처리 일시',
                render: (r) => formatDateTime(r.createdAt),
              },
              {
                key: 'type',
                header: '유형',
                render: (r) => {
                  const lock = isCoinLockLedgerType(r.type)
                  return (
                    <Badge
                      tone={
                        lock
                          ? 'warning'
                          : r.direction === 'IN'
                            ? 'success'
                            : 'danger'
                      }
                    >
                      {lock
                        ? coinLedgerTypeLabel(r.type)
                        : r.direction === 'IN'
                          ? '지급'
                          : '사용'}
                    </Badge>
                  )
                },
              },
              {
                key: 'delta',
                header: '변동',
                align: 'right',
                render: (r) => {
                  const lock = isCoinLockLedgerType(r.type)
                  const signed = `${r.direction === 'IN' ? '+' : '−'}${formatCoinAmount(r.amount)}`
                  return (
                    <span
                      className={cn(
                        'font-medium tabular-nums',
                        lock
                          ? 'text-warning'
                          : r.direction === 'IN'
                            ? 'text-success'
                            : 'text-danger',
                      )}
                    >
                      {signed}
                    </span>
                  )
                },
              },
              {
                key: 'balance',
                header: '대상 잔액',
                render: (r) => coinBalanceTypeLabel(r.balanceType),
              },
              {
                key: 'ref',
                header: '참조번호',
                render: (r) => (
                  <span className="font-mono text-caption text-text-secondary">
                    {coinReferenceLabel(r.reference)}
                  </span>
                ),
              },
              {
                key: 'reason',
                header: '사유',
                render: (r) => (
                  <span className="text-text-secondary">
                    {coinLedgerTypeLabel(r.type)}
                  </span>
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
                      onSelectEntry(r)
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
