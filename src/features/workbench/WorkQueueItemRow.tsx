import { Amount, Badge, RelativeTime } from '@/design-system'
import {
  WORKBENCH_SLA_MINUTES,
  WORKBENCH_TYPE_LABEL,
} from '@/features/workbench/workbenchTypes'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { cn } from '@/shared/lib/utils'

type Props = {
  item: WorkQueueItem
  selected: boolean
  onSelect: () => void
}

/**
 * 대기열 한 줄 표준: 유형 · 대기 시간(SLA 색) / 대상 · 금액 / 사유 · 상태·담당.
 * 열어 보지 않고도 "급한지·큰지·누가 맡았는지"를 고를 수 있게 한다.
 */
export function WorkQueueItemRow({ item, selected, onSelect }: Props) {
  const sla = WORKBENCH_SLA_MINUTES[item.type]
  const showAssignment = item.capabilities.assignable && item.assigned != null

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'relative w-full border-b border-border px-4 py-3 text-left transition-colors duration-[var(--duration-fast)]',
        selected ? 'bg-brand-soft' : 'hover:bg-bg-subtle',
      )}
    >
      {selected ? (
        <span
          className="absolute inset-y-0 left-0 w-[3px] bg-brand"
          aria-hidden
        />
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-label font-medium text-text-tertiary">
            {WORKBENCH_TYPE_LABEL[item.type]}
          </span>
          {item.priority === 'HIGH' ? <Badge tone="danger">긴급</Badge> : null}
        </div>
        <RelativeTime
          iso={item.createdAt}
          warnAfterMinutes={sla.warn}
          overAfterMinutes={sla.over}
          className="shrink-0 text-label"
        />
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold text-text">
          {item.subjectLabel}
        </p>
        {item.amount ? (
          <Amount
            value={item.amount}
            unit={item.amountUnit}
            className="shrink-0 text-sm"
          />
        ) : null}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-label text-text-secondary">
          {item.title}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          {showAssignment ? (
            <Badge tone={item.assigned ? 'neutral' : 'warning'}>
              {item.assigned ? '담당 있음' : '미배정'}
            </Badge>
          ) : (
            <span className="text-label text-text-tertiary">
              {item.statusLabel}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
