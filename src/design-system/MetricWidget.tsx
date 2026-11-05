import { cn } from '@/shared/lib/utils'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  label: string
  value: number | string
  hint?: string
  icon?: ReactNode
  onClick?: () => void
  className?: string
}

/**
 * Entity 360 상세 상단 대시보드 KPI.
 * 목록 필터용 `SummaryMetricCard`와 역할을 분리한다.
 */
export function MetricWidget({
  label,
  value,
  hint,
  icon,
  onClick,
  className,
}: Props) {
  const display =
    typeof value === 'number' ? value.toLocaleString('ko-KR') : value

  const body = (
    <>
      {icon ? (
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"
          aria-hidden
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-text-secondary">{label}</span>
        <span className="mt-0.5 block text-xl font-semibold tabular-nums text-text">
          {display}
        </span>
        {hint ? (
          <span className="mt-0.5 block text-sm text-text-tertiary">{hint}</span>
        ) : null}
      </span>
      {onClick ? (
        <ChevronRight
          size={18}
          strokeWidth={1.75}
          className="shrink-0 text-text-tertiary"
          aria-hidden
        />
      ) : null}
    </>
  )

  const shell = cn(
    'flex w-full items-center gap-3 rounded-ds border border-border bg-surface px-4 py-3 text-left',
    onClick && 'transition-colors hover:border-border-strong',
    className,
  )

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={shell}>
        {body}
      </button>
    )
  }

  return <div className={shell}>{body}</div>
}
