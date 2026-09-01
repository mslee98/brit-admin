import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

/**
 * disabled 버튼·제한 사유 등 짧은 인라인 안내.
 */
export function FieldHint({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'warning'
  className?: string
}) {
  return (
    <p
      className={cn(
        'text-sm',
        tone === 'warning' ? 'text-warning' : 'text-text-tertiary',
        className,
      )}
    >
      {children}
    </p>
  )
}
