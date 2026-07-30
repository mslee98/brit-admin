import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  className?: string
  padding?: boolean
}

/**
 * Bordered content block on the white main canvas.
 * Header and main share --surface; use Surface to group filters/tables with hairline border.
 */
export function Surface({ children, className, padding = true }: Props) {
  return (
    <div
      className={cn(
        'rounded-ds border border-border bg-surface',
        padding && 'p-[var(--space-card)]',
        className,
      )}
    >
      {children}
    </div>
  )
}
