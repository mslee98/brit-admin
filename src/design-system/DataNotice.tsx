import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

/**
 * Marks UI values that are provisional, mocked, or page-scoped — not production truth.
 */
export function SampleBadge({
  children = '샘플',
  className,
}: {
  children?: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1.5 py-0.5 text-caption font-medium',
        'bg-warning-soft text-warning',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function DataNotice({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        'mb-3 rounded-ds-sm border border-border bg-bg px-3 py-2 text-sm text-text-secondary',
        className,
      )}
    >
      {children}
    </p>
  )
}
