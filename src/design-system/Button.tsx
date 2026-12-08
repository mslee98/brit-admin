import { cn } from '@/shared/lib/utils'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

/**
 * - primary: 화면의 주요 행동 1개 (승인·저장)
 * - secondary: 회색 면 버튼 (취소·보조)
 * - weak: 파란 약한 강조 (맡기·열기 등 비파괴 행동)
 * - ghost: 텍스트형 (툴바·링크성 행동)
 * - danger: 되돌리기 어려운 확정 (거절·강제 취소)
 * - dangerWeak: 위험 행동의 진입 버튼 (Drawer 열기 전)
 */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'weak'
  | 'ghost'
  | 'danger'
  | 'dangerWeak'

export type ButtonSize = 'sm' | 'md' | 'lg'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** 부모 너비를 채운다 (ActionBar·모바일 시트) */
  block?: boolean
  children: ReactNode
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-[var(--text-on-color)] hover:bg-brand-hover active:bg-brand-pressed',
  secondary: 'bg-bg text-text-body hover:bg-bg-pressed active:bg-bg-pressed',
  weak: 'bg-brand-soft text-brand hover:bg-brand-soft-hover',
  ghost: 'bg-transparent text-text-secondary hover:bg-bg hover:text-text',
  danger:
    'bg-danger text-[var(--text-on-color)] hover:bg-danger-hover active:bg-danger-hover',
  dangerWeak: 'bg-danger-soft text-danger hover:bg-danger-soft-hover',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-[var(--control-h-sm)] px-[var(--control-px-sm)] text-[length:var(--control-font-sm)]',
  md: 'h-[var(--control-h-md)] px-[var(--control-px-md)] text-[length:var(--control-font-md)]',
  lg: 'h-[var(--control-h-lg)] px-[var(--control-px-lg)] text-[length:var(--control-font-lg)]',
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  {
    variant = 'primary',
    size = 'md',
    block = false,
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
        'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--control-radius)] font-semibold transition-colors duration-[var(--duration-fast)]',
        'disabled:cursor-not-allowed disabled:bg-bg disabled:text-text-disabled',
        sizes[size],
        variants[variant],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})
