import { cn } from '@/shared/lib/utils'
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

export function Input({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-ds-sm border border-border bg-surface px-3 py-2 text-sm text-text outline-none placeholder:text-text-tertiary focus:border-brand',
        className,
      )}
      {...rest}
    />
  )
}

export function Textarea({
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full resize-y rounded-ds-sm border border-border bg-surface px-3 py-2 text-sm text-text outline-none placeholder:text-text-tertiary focus:border-brand',
        className,
      )}
      {...rest}
    />
  )
}

export function Select({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <select
      className={cn(
        'rounded-ds-sm border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-brand',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  )
}

export function FilterBar({
  children,
  onReset,
  className,
}: {
  children: ReactNode
  onReset?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'mb-4 flex flex-wrap items-center gap-2 border-b border-border pb-3',
        className,
      )}
    >
      {children}
      {onReset ? (
        <button
          type="button"
          onClick={onReset}
          className="ml-auto text-label text-text-secondary hover:text-text"
        >
          초기화
        </button>
      ) : null}
    </div>
  )
}
