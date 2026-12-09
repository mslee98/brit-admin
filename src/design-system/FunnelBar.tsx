import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'
import { Badge } from './Badge'

export type FunnelStep = {
  label: string
  count: number
}

function percent(numerator: number, denominator: number): string | null {
  if (denominator === 0) return null
  const pct = (numerator / denominator) * 100
  return `${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%`
}

/**
 * 단계별 남은 건수 — 막대 길이는 첫 단계 대비, 오른쪽은 바로 앞 단계 대비 전환율.
 * 가장 많이 빠지는 단계(앞 단계 대비 잃은 비율이 가장 큰 곳)에 배지를 붙인다.
 * 한 계열이라 범례는 두지 않는다 (제목이 무엇인지 말한다).
 */
export function FunnelBar({
  steps,
  footer,
  dropLabel = '가장 많이 빠지는 단계',
}: {
  steps: FunnelStep[]
  /** 단계 아래 보조 줄 (만료·취소 건수, 단계별 시간 등) */
  footer?: ReactNode
  dropLabel?: string
}) {
  const top = steps[0]?.count ?? 0

  let worstIndex = -1
  let worstLoss = 0
  steps.forEach((step, index) => {
    if (index === 0) return
    const before = steps[index - 1].count
    if (before === 0) return
    const loss = (before - step.count) / before
    if (loss > worstLoss) {
      worstLoss = loss
      worstIndex = index
    }
  })

  return (
    <div>
      <ol className="flex flex-col gap-2.5">
        {steps.map((step, index) => {
          const width = top > 0 ? Math.max((step.count / top) * 100, 0) : 0
          const conversion =
            index === 0 ? null : percent(step.count, steps[index - 1].count)
          const worst = index === worstIndex
          return (
            <li
              key={step.label}
              className="grid grid-cols-[minmax(4.5rem,7.5rem)_minmax(0,1fr)_6.5rem] items-center gap-3"
            >
              <span className="truncate text-sm text-text-body">{step.label}</span>
              <span className="h-5 rounded-[var(--radius-xs)] bg-bg">
                <span
                  className={cn(
                    'block h-full rounded-[var(--radius-xs)]',
                    worst ? 'bg-[var(--chart-2)]' : 'bg-[var(--chart-1)]',
                  )}
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="flex items-center justify-end gap-2 text-sm tabular-nums">
                <span className="font-semibold text-text">
                  {step.count.toLocaleString('ko-KR')}
                </span>
                <span className="w-12 text-right text-text-tertiary">
                  {conversion ?? ''}
                </span>
              </span>
              {worst ? (
                <span className="col-start-2 col-end-4 -mt-1.5">
                  <Badge tone="neutral">
                    {dropLabel} · {percent(steps[index - 1].count - step.count, steps[index - 1].count)} 빠짐
                  </Badge>
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>
      {footer ? (
        <div className="mt-3 text-sm text-text-secondary">{footer}</div>
      ) : null}
    </div>
  )
}
