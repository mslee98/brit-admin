import { cn } from '@/shared/lib/utils'

export type TabItem = {
  id: string
  label: string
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
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors',
              active
                ? 'border-text font-semibold text-text'
                : 'border-transparent text-text-secondary hover:text-text',
            )}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
