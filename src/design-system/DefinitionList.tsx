import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

export type DefinitionItem = {
  label: string
  value: ReactNode
}

type Props = {
  items: DefinitionItem[]
  columns?: 1 | 2
  /** Horizontal label+value pairs; denser for drawers */
  dense?: boolean
  className?: string
}

export function DefinitionList({
  items,
  columns = 1,
  dense = false,
  className,
}: Props) {
  if (dense) {
    return (
      <dl
        className={cn(
          'grid gap-x-4 gap-y-1.5',
          columns === 2 ? 'grid-cols-2' : 'grid-cols-1',
          className,
        )}
      >
        {items.map((item) => (
          <div
            key={item.label}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-2 text-sm"
          >
            <dt className="shrink-0 text-text-tertiary">{item.label}</dt>
            <dd className="min-w-0 break-words text-text-body">{item.value}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <dl
      className={cn(
        'gap-3',
        columns === 2 ? 'grid sm:grid-cols-2' : 'flex flex-col',
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-text-tertiary">{item.label}</dt>
          <dd className="mt-0.5 text-sm text-text-body">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
