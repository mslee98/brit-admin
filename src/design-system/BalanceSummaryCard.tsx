import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

export type BalanceBreakdownItem = {
  label: string
  value: ReactNode
  hint?: string
}

type Props = {
  totalLabel: string
  totalValue: ReactNode
  /** e.g. "Coin" shown under the total */
  unit?: string
  items: BalanceBreakdownItem[]
  meta?: ReactNode
  className?: string
}

/**
 * 자산 잔액 요약 — 총액 중심 + 분해 항목 + 선택 메타.
 * Coin·업체 포인트 등 단위만 바꿔 재사용한다.
 */
export function BalanceSummaryCard({
  totalLabel,
  totalValue,
  unit,
  items,
  meta,
  className,
}: Props) {
  return (
    <div
      className={cn(
        'grid gap-4 lg:grid-cols-[minmax(11rem,0.9fr)_minmax(0,1.2fr)_minmax(0,1fr)]',
        className,
      )}
    >
      <div className="flex flex-col justify-center rounded-ds-sm bg-bg px-4 py-5">
        <p className="text-sm text-text-secondary">{totalLabel}</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-text">
          {totalValue}
        </p>
        {unit ? (
          <p className="mt-0.5 text-sm text-text-tertiary">{unit}</p>
        ) : null}
      </div>

      <dl className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-sm text-text-secondary">{item.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-text">
              {item.value}
            </dd>
            {item.hint ? (
              <p className="mt-0.5 text-caption text-text-tertiary">{item.hint}</p>
            ) : null}
          </div>
        ))}
      </dl>

      {meta ? (
        <div className="min-w-0 border-t border-border pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
          {meta}
        </div>
      ) : null}
    </div>
  )
}
