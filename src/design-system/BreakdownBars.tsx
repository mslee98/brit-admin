import type { ReactNode } from 'react'

export type BreakdownRow = {
  key: string
  label: string
  count: number
  /** 금액이 있는 분류만 — 보조로 흐리게 */
  amount?: ReactNode
}

/**
 * 사유·결말별 가로 막대 — 막대 길이는 가장 많은 항목 대비, 끝에 건수 하나.
 * 비중(%)은 전체 대비라 건수 옆에 흐리게, 금액은 그 아래 줄.
 * 차트 라이브러리 없이 그린다 (한 계열·몇 줄이라 충분하다).
 */
export function BreakdownBars({
  rows,
  empty = '이 기간에는 없어요',
}: {
  rows: BreakdownRow[]
  empty?: string
}) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-text-tertiary">{empty}</p>
  }
  const max = Math.max(...rows.map((row) => row.count), 0)
  const total = rows.reduce((sum, row) => sum + row.count, 0)

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const width = max > 0 ? (row.count / max) * 100 : 0
        const share = total > 0 ? Math.round((row.count / total) * 100) : 0
        return (
          <li key={row.key}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-text-body" title={row.label}>
                {row.label}
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold text-text">
                  {row.count.toLocaleString('ko-KR')}건
                </span>
                <span className="ml-1.5 text-text-tertiary">{share}%</span>
              </span>
            </div>
            <span className="block h-2 rounded-full bg-bg">
              <span
                className="block h-full rounded-full bg-[var(--chart-1)]"
                style={{ width: `${width}%` }}
              />
            </span>
            {row.amount != null ? (
              <div className="mt-0.5 text-right text-caption text-text-tertiary">
                {row.amount}
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
