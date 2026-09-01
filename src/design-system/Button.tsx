import { cn } from '@/shared/lib/utils'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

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

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  {
    variant = 'primary',
    size = 'md',
    className,
    children,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-1.5 rounded-ds-sm text-sm font-medium transition-colors',
        size === 'sm' ? 'px-3 py-1.5' : 'px-3.5 py-2',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
