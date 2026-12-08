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
        'h-[var(--control-h-md)] w-full rounded-[var(--control-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm text-text outline-none transition-colors placeholder:text-text-disabled hover:border-text-tertiary focus:border-[var(--input-border-focus)] focus:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--input-bg-disabled)] disabled:text-text-tertiary',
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
        'w-full resize-y rounded-[var(--control-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-text outline-none transition-colors placeholder:text-text-disabled hover:border-text-tertiary focus:border-[var(--input-border-focus)] focus:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--input-bg-disabled)] disabled:text-text-tertiary',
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
        // 브라우저 기본 화살표는 위치·크기가 OS마다 달라 숨기고 .ds-select 화살표를 쓴다
        'ds-select h-[var(--control-h-md)] cursor-pointer appearance-none rounded-[var(--control-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] pl-3 pr-9 text-sm text-text outline-none transition-colors hover:border-text-tertiary focus:border-[var(--input-border-focus)] focus:shadow-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--input-bg-disabled)] disabled:text-text-tertiary',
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
