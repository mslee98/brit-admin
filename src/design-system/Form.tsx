import { Button } from './Button'
import { cn } from '@/shared/lib/utils'
import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-ds-sm border border-border bg-surface px-3 py-2 text-sm text-text outline-none placeholder:text-text-tertiary focus:border-brand',
        className,
      )}
      {...rest}
    />
  )
})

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
        'h-9 rounded-ds-sm border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-brand',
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
        'mb-4 flex flex-wrap items-center gap-[var(--space-2)] border-b border-border pb-3',
        className,
      )}
    >
      {children}
      {onReset ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="ml-auto"
        >
          초기화
        </Button>
      ) : null}
    </div>
  )
}
