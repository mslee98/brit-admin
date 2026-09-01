import { cn } from '@/shared/lib/utils'

type Props = {
  label: string
  value: number | string
  selected?: boolean
  hint?: string
  onClick?: () => void
  className?: string
}

/**
 * Clickable summary metric used on list pages as a quick filter.
 */
export function SummaryMetricCard({
  label,
  value,
  selected = false,
  hint,
  onClick,
  className,
}: Props) {
  const display =
    typeof value === 'number' ? value.toLocaleString('ko-KR') : value

  const body = (
    <>
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-1 text-xl font-semibold text-text">{display}</p>
      {hint ? (
        <p className="mt-1 text-sm text-text-tertiary">{hint}</p>
      ) : null}
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'rounded-ds border px-4 py-3 text-left transition-colors',
          selected
            ? 'border-brand bg-brand-soft'
            : 'border-border bg-surface hover:border-border-strong',
          className,
        )}
      >
        {body}
      </button>
    )
  }

  return (
    <div
      className={cn(
        'rounded-ds border border-border bg-surface px-4 py-3',
        className,
      )}
    >
      {body}
    </div>
  )
}
