import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type FormFieldProps = {
  label: string
  children: ReactNode
  hint?: ReactNode
  error?: ReactNode
  className?: string
  /** Stretch direct child control to full width (default true) */
  fullWidth?: boolean
}

/**
 * Label + control + optional hint/error with fixed DS spacing.
 * Label↔control: --space-1 (4px). Hint/error below: --space-1.
 */
export function FormField({
  label,
  children,
  hint,
  error,
  className,
  fullWidth = true,
}: FormFieldProps) {
  return (
    <label
      className={cn(
        'flex flex-col gap-[var(--space-1)]',
        fullWidth && '[&>*:not(span):not(p)]:w-full',
        className,
      )}
    >
      <span className="text-label font-medium text-text-secondary">{label}</span>
      {children}
      {error ? (
        <span className="text-caption text-danger">{error}</span>
      ) : hint ? (
        <span className="text-caption text-text-tertiary">{hint}</span>
      ) : null}
    </label>
  )
}

type CheckboxFieldProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

/** Inline checkbox + label (permissions, toggles). */
export function CheckboxField({
  label,
  checked,
  onChange,
  disabled,
  className,
}: CheckboxFieldProps) {
  return (
    <label
      className={cn(
        'flex items-center gap-[var(--space-2)] text-sm text-text-body',
        disabled && 'opacity-50',
        className,
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 accent-brand"
      />
      {label}
    </label>
  )
}

type FormStackProps = {
  children: ReactNode
  className?: string
  /** Field-to-field gap. Default --space-3 (12px). */
  gap?: '2' | '3' | '4'
}

/**
 * Vertical stack for forms / drawer bodies.
 * Prefer this over ad-hoc space-y-* / mt-*.
 */
export function FormStack({
  children,
  className,
  gap = '3',
}: FormStackProps) {
  const gapClass =
    gap === '2'
      ? 'gap-[var(--space-2)]'
      : gap === '4'
        ? 'gap-[var(--space-4)]'
        : 'gap-[var(--space-3)]'

  return (
    <div className={cn('flex flex-col', gapClass, className)}>{children}</div>
  )
}
