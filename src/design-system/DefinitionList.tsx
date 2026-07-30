import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

export type DefinitionItem = {
  label: string
  value: ReactNode
}

type Props = {
  items: DefinitionItem[]
  columns?: 1 | 2
  className?: string
}

export function DefinitionList({ items, columns = 1, className }: Props) {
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
          <dt className="text-caption text-text-tertiary">{item.label}</dt>
          <dd className="mt-0.5 text-sm text-text-body">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
