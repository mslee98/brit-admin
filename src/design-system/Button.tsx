import { cn } from '@/shared/lib/utils'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  children: ReactNode
  size?: 'sm' | 'md'
}

const variants: Record<Variant, string> = {
  primary:
    'bg-brand text-white hover:bg-brand-hover disabled:opacity-50',
  secondary:
    'bg-surface text-text border border-border hover:bg-bg disabled:opacity-50',
  ghost: 'bg-transparent text-text-secondary hover:bg-bg hover:text-text',
  danger:
    'bg-danger text-white hover:opacity-90 disabled:opacity-50',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-ds-sm font-medium transition-colors',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
