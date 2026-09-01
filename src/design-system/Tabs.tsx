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
              'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm transition-colors',
              active
                ? 'border-text font-semibold text-text'
                : 'border-transparent text-text-secondary hover:text-text',
            )}
          >
            {item.label}
            {showCount ? (
              <Badge
                tone={active ? 'brand' : 'neutral'}
                className="min-w-5 justify-center px-1.5 py-0 text-caption tabular-nums"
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
