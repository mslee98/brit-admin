import { Badge, RelativeTime } from '@/design-system'
import { WORKBENCH_TYPE_LABEL } from '@/features/workbench/workbenchTypes'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { cn } from '@/shared/lib/utils'

type Props = {
  item: WorkQueueItem
  selected: boolean
  onSelect: () => void
}

export function WorkQueueItemRow({ item, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full border-b border-border px-3 py-3 text-left transition-colors',
        selected ? 'bg-brand-soft' : 'hover:bg-bg',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium text-text-secondary">
            {WORKBENCH_TYPE_LABEL[item.type]}
          </span>
          {item.priority === 'HIGH' ? (
            <Badge tone="danger">긴급</Badge>
          ) : null}
        </div>
        <RelativeTime
          iso={item.createdAt}
          className="shrink-0 text-sm text-text-tertiary"
        />
      </div>
      <p className="mt-1 truncate text-sm font-medium text-text">{item.title}</p>
      <p className="mt-0.5 truncate text-sm text-text-tertiary">
        {item.subjectLabel}
      </p>
      <p className="mt-1.5 truncate text-sm text-text-secondary">
        {item.statusLabel}
      </p>
    </button>
  )
}
