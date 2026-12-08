import { cn, formatCoinAmount } from '@/shared/lib/utils'

type Props = {
  /** bigint 문자열 또는 number */
  value: string | number | null | undefined
  /** 표시 단위 — '원' | 'Coin' 등 */
  unit?: string
  size?: 'body' | 'section' | 'display'
  /** +/- 부호와 색을 붙인다 (지급·차감 내역) */
  signed?: boolean
  className?: string
}

const sizeClass = {
  body: 'text-sm font-medium',
  section: 'text-section font-bold',
  display: 'text-display font-bold tracking-[var(--letter-spacing-title)]',
} as const

/** 금액 표기 단일 컴포넌트 — 자릿수 정렬·단위·부호 규칙을 한 곳에서 지킨다. */
export function Amount({
  value,
  unit,
  size = 'body',
  signed = false,
  className,
}: Props) {
  if (value == null || value === '') {
    return <span className={cn('text-text-tertiary', className)}>—</span>
  }
  const raw = String(value)
  const negative = raw.startsWith('-')
  const abs = negative ? raw.slice(1) : raw
  const sign = signed ? (negative ? '−' : '+') : negative ? '−' : ''
  return (
    <span
      className={cn(
        'tabular-nums text-text',
        sizeClass[size],
        signed && (negative ? 'text-danger' : 'text-brand'),
        className,
      )}
    >
      {sign}
      {formatCoinAmount(abs)}
      {unit ? <span className="ml-0.5 font-medium">{unit}</span> : null}
    </span>
  )
}
