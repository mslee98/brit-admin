import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Props = {
  label: ReactNode
  active?: boolean
  count?: number
  onClick?: () => void
  onRemove?: () => void
  className?: string
}

/**
 * 목록 큐/필터용 칩.
 * - `onClick`: 토글형(인박스 큐 등)
 * - `onRemove`만: 활성 필터 표시용(읽기 + 제거)
 * - 둘 다 없으면: 읽기 전용 표시
 */
export function FilterChip({
  label,
  active = false,
  count,
  onClick,
  onRemove,
  className,
}: Props) {
  const countSuffix =
    typeof count === 'number' && count > 0 ? ` ${count}` : ''

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'inline-flex h-8 items-center rounded-ds-sm px-2.5 text-sm font-medium transition-colors',
          active
            ? 'bg-brand text-white'
            : 'bg-bg text-text-secondary hover:text-text',
          className,
        )}
      >
        {label}
        {countSuffix}
      </button>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-sm text-text-secondary',
        className,
      )}
    >
      <span>
        {label}
        {countSuffix}
      </span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="rounded-ds-sm px-0.5 text-text-tertiary hover:text-text"
          aria-label="필터 해제"
        >
          ×
        </button>
      ) : null}
    </span>
  )
}
