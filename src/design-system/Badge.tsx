import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger'

const tones: Record<Tone, string> = {
  neutral: 'bg-bg text-text-secondary',
  brand: 'bg-brand-soft text-brand',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning-strong',
  danger: 'bg-danger-soft text-danger',
}

type Props = {
  children: ReactNode
  tone?: Tone
  className?: string
}

export function Badge({ children, tone = 'neutral', className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex h-[var(--badge-h)] shrink-0 items-center whitespace-nowrap rounded-[var(--badge-radius)] px-[var(--badge-px)] text-[length:var(--badge-font)] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
