import { cn } from '@/shared/lib/utils'

export type SegmentedOption<T extends string> = {
  value: T
  label: string
  /** 라벨 옆 건수 */
  count?: number
}

type Props<T extends string> = {
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  size?: 'sm' | 'md'
  /** 부모 너비를 균등 분할 */
  block?: boolean
  'aria-label'?: string
  className?: string
}

/**
 * 2~4개 중 하나를 고르는 토글 (담당 범위·보기 전환·이관 대상).
 * 탭(화면 전환)이나 필터 칩(다중 선택)과 구분해서 쓴다.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  size = 'sm',
  block = false,
  className,
  ...aria
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={aria['aria-label']}
      className={cn(
        'inline-flex rounded-[var(--control-radius)] bg-bg p-0.5',
        block && 'flex w-full',
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[calc(var(--control-radius)-2px)] font-medium transition-colors duration-[var(--duration-fast)]',
              size === 'sm'
                ? 'h-[calc(var(--control-h-sm)-4px)] px-2.5 text-label'
                : 'h-[calc(var(--control-h-md)-4px)] px-3.5 text-sm',
              block && 'flex-1',
              selected
                ? 'bg-surface text-text shadow-ds-sm'
                : 'text-text-secondary hover:text-text',
            )}
          >
            {option.label}
            {option.count != null ? (
              <span
                className={cn(
                  'tabular-nums',
                  selected ? 'text-brand' : 'text-text-tertiary',
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
