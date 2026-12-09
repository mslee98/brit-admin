import { computeDelta } from '@/shared/lib/delta'
import { cn } from '@/shared/lib/utils'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** 오르면 좋은지 — 나쁜 방향 빨강, 좋은 방향 초록, 'none'은 색 없음 */
export type GoodDirection = 'up' | 'down' | 'none'

type Props = {
  label: string
  /** 이미 표기를 마친 값 ("128건", <Amount/>) */
  value: ReactNode
  /** 증감 계산용 원값 — 직전이 null·0이면 '—' */
  compare?: {
    value: string | number | null
    previous: string | number | null
  }
  goodDirection?: GoodDirection
  /** "전날" · "직전 주" — 증감 옆에 붙는다. null이면 증감을 숨긴다 (누적) */
  comparisonLabel?: string | null
  /** 값 아래 보조 줄 (한 줄에 하나) */
  sub?: ReactNode[]
  /** 분자/분모 같은 설명 — 마우스를 올리면 보인다 */
  hint?: string
  /** 머리 오른쪽 작은 표시 ("지금 기준") */
  badge?: ReactNode
  /** 누르면 이동할 목록·상세 — 기간 필터를 실제로 받는 곳만 */
  to?: string
  className?: string
}

const deltaTone = {
  good: 'text-success',
  bad: 'text-danger',
  neutral: 'text-text-tertiary',
} as const

/**
 * 대시보드 핵심 수치 카드 — 값 · 증감(▲▼ + 색) · 보조 줄.
 * Entity 360 상단 `MetricWidget`과 달리 기간 비교를 싣는다.
 * 색만으로 방향을 말하지 않게 늘 화살표를 함께 둔다.
 */
export function KpiCard({
  label,
  value,
  compare,
  goodDirection = 'up',
  comparisonLabel,
  sub,
  hint,
  badge,
  to,
  className,
}: Props) {
  const delta =
    compare && comparisonLabel
      ? computeDelta(compare.value, compare.previous)
      : null
  const showDelta = Boolean(compare && comparisonLabel)

  let tone: keyof typeof deltaTone = 'neutral'
  if (delta && delta.direction !== 'flat' && goodDirection !== 'none') {
    tone = delta.direction === goodDirection ? 'good' : 'bad'
  }

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm text-text-secondary" title={hint}>
          {label}
          {hint ? (
            <span className="ml-1 text-text-tertiary" aria-label={hint}>
              ⓘ
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {badge}
          {to ? (
            <ChevronRight
              size={16}
              strokeWidth={1.75}
              className="text-text-tertiary"
              aria-hidden
            />
          ) : null}
        </span>
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-display font-bold text-text">{value}</span>
        {showDelta ? (
          <span
            className={cn('text-sm font-semibold tabular-nums', deltaTone[tone])}
            title={comparisonLabel ? `${comparisonLabel} 대비` : undefined}
          >
            {delta == null
              ? '—'
              : delta.direction === 'flat'
                ? `– ${delta.text}`
                : `${delta.direction === 'up' ? '▲' : '▼'} ${delta.text}`}
          </span>
        ) : null}
      </div>
      {sub?.length ? (
        <div className="mt-1.5 flex flex-col gap-0.5 text-sm text-text-secondary">
          {sub.map((line, index) => (
            <span key={index} className="tabular-nums">
              {line}
            </span>
          ))}
        </div>
      ) : null}
    </>
  )

  const shell = cn(
    'block h-full rounded-[var(--card-radius)] border border-border bg-surface p-[var(--card-padding)]',
    className,
  )

  if (to) {
    return (
      <Link
        to={to}
        className={cn(shell, 'transition-colors hover:border-border-strong hover:bg-bg-subtle')}
      >
        {body}
      </Link>
    )
  }
  return <section className={shell}>{body}</section>
}
