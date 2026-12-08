import { cn } from '@/shared/lib/utils'
import { Badge } from './Badge'

export type TabItem = {
  id: string
  label: string
  /** Shown next to the label when > 0 */
  count?: number
}

type Props = {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  className?: string
}

export function Tabs({ items, value, onChange, className }: Props) {
  return (
    <div
      className={cn(
        'flex gap-1 overflow-x-auto border-b border-border',
        className,
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.id === value
        const showCount =
          typeof item.count === 'number' && item.count > 0
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              '-mb-px inline-flex h-[var(--control-h-lg)] shrink-0 items-center gap-1.5 border-b-2 px-3 text-body-lg transition-colors duration-[var(--duration-fast)]',
              active
                ? 'border-text font-bold text-text'
                : 'border-transparent font-medium text-text-tertiary hover:text-text-secondary',
            )}
          >
            {item.label}
            {showCount ? (
              <Badge
                tone={active ? 'brand' : 'neutral'}
                className="min-w-5 justify-center px-1.5 tabular-nums"
              >
                {item.count}
              </Badge>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
