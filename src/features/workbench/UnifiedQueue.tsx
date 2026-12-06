import { EmptyState, Input, Pagination } from '@/design-system'
import { WorkQueueItemRow } from '@/features/workbench/WorkQueueItemRow'
import {
  WORK_QUEUE_WINDOW,
  type WorkQueueFilterType,
  type WorkQueueItem,
} from '@/features/workbench/workQueueTypes'
import {
  useWorkQueue,
  type DisputeScope,
} from '@/features/workbench/useWorkQueue'
import { opsSummaryApi } from '@/shared/api/ops-summary'
import { cn } from '@/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { Inbox } from 'lucide-react'
import { useMemo, useState } from 'react'

type Props = {
  filterType: WorkQueueFilterType
  selectedKey: string | null
  onSelect: (item: WorkQueueItem) => void
  onChangeFilterType: (type: WorkQueueFilterType) => void
}

export function UnifiedQueue({
  filterType,
  selectedKey,
  onSelect,
  onChangeFilterType,
}: Props) {
  const [keyword, setKeyword] = useState('')
  const [scope, setScope] = useState<DisputeScope>('all')
  const [urgentOnly, setUrgentOnly] = useState(false)
  const [page, setPage] = useState(1)

  const { data, isLoading, isError } = useWorkQueue({
    type: filterType,
    scope:
      filterType === 'dispute' || filterType === 'inquiry' ? scope : undefined,
    urgentOnly,
    page: filterType === 'all' ? 1 : page,
    keyword,
  })

  const { data: summary } = useQuery({
    queryKey: ['ops-summary'],
    queryFn: () => opsSummaryApi.get(),
    refetchInterval: 30_000,
  })

  const items = data?.items ?? []
  const totalItems = data?.totalItems ?? 0

  const otherPendingHint = useMemo(() => {
    if (!summary || items.length > 0) return null
    const hints: { type: WorkQueueFilterType; label: string; count: number }[] =
      []
    if (filterType !== 'dispute' && summary.openDisputes > 0) {
      hints.push({
        type: 'dispute',
        label: '분쟁',
        count: summary.openDisputes,
      })
    }
    if (filterType !== 'registration' && summary.pendingRegistrations > 0) {
      hints.push({
        type: 'registration',
        label: '가입 심사',
        count: summary.pendingRegistrations,
      })
    }
    if (filterType !== 'bank' && summary.pendingBankAccountChanges > 0) {
      hints.push({
        type: 'bank',
        label: '계좌 변경',
        count: summary.pendingBankAccountChanges,
      })
    }
    if (filterType !== 'purchase' && summary.pendingCoinPurchases > 0) {
      hints.push({
        type: 'purchase',
        label: '충전',
        count: summary.pendingCoinPurchases,
      })
    }
    if (filterType !== 'timeout' && summary.timedOutTrades > 0) {
      hints.push({
        type: 'timeout',
        label: '입금 초과',
        count: summary.timedOutTrades,
      })
    }
    if (filterType !== 'recon' && summary.reconQueueCount > 0) {
      hints.push({
        type: 'recon',
        label: '대사',
        count: summary.reconQueueCount,
      })
    }
    return hints[0] ?? null
  }, [summary, items.length, filterType])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2 border-b border-border px-3 py-3">
        <Input
          placeholder="업무·대상 검색"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          className="w-full"
        />
        <div className="flex flex-wrap items-center gap-2">
          {filterType === 'dispute' || filterType === 'inquiry' ? (
            <div
              className="inline-flex rounded-ds-sm border border-border p-0.5"
              role="group"
              aria-label="담당 범위"
            >
              {(
                [
                  { id: 'unassigned' as const, label: '미배정' },
                  { id: 'mine' as const, label: '내 담당' },
                  { id: 'all' as const, label: '전체' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setScope(item.id)
                    setPage(1)
                  }}
                  className={cn(
                    'h-7 rounded-ds-sm px-2.5 text-sm transition-colors',
                    scope === item.id
                      ? 'bg-bg font-medium text-text'
                      : 'text-text-secondary hover:text-text',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setUrgentOnly((v) => !v)
              setPage(1)
            }}
            className={cn(
              'inline-flex h-8 items-center rounded-ds-sm border px-2.5 text-sm font-medium transition-colors',
              urgentOnly
                ? 'border-warning bg-warning/10 text-warning'
                : 'border-border text-text-secondary hover:bg-bg hover:text-text',
            )}
            aria-pressed={urgentOnly}
          >
            긴급만
          </button>
        </div>
        {filterType === 'all' ? (
          <p className="text-sm text-text-tertiary">
            유형별로 가장 오래 기다린 {WORK_QUEUE_WINDOW}건씩 모아 긴급 →
            오래된 순으로 보여줘요.
          </p>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : isError ? (
          <EmptyState
            title="업무 목록을 불러오지 못했어요"
            description="잠시 후 다시 시도해 주세요."
          />
        ) : items.length === 0 ? (
          <div className="p-2">
            <EmptyState
              title="이 필터에 대기 업무가 없어요"
              description={
                otherPendingHint
                  ? `${otherPendingHint.label} ${otherPendingHint.count}건이 있어요.`
                  : '새 접수가 오면 여기에 쌓여요.'
              }
              icon={<Inbox size={28} strokeWidth={1.5} />}
              actionLabel={
                otherPendingHint
                  ? `${otherPendingHint.label} 보기`
                  : undefined
              }
              onAction={
                otherPendingHint
                  ? () => onChangeFilterType(otherPendingHint.type)
                  : undefined
              }
            />
          </div>
        ) : (
          items.map((item) => (
            <WorkQueueItemRow
              key={item.key}
              item={item}
              selected={selectedKey === item.key}
              onSelect={() => onSelect(item)}
            />
          ))
        )}
      </div>

      {filterType !== 'all' && totalItems > WORK_QUEUE_WINDOW ? (
        <div className="border-t border-border px-3 py-2">
          <Pagination
            page={page}
            size={WORK_QUEUE_WINDOW}
            total={totalItems}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </div>
  )
}
