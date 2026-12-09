import { useState } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactNumber } from '@/shared/lib/utils'
import { DataTable } from './DataTable'
import { SegmentedControl } from './SegmentedControl'

/** 계열 색 — 정해진 순서로만 (tokens.css `--chart-*`). 3개를 넘기지 않는다 */
const SERIES_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'] as const

export type TrendSeries = {
  /** 데이터 행의 숫자 키 */
  key: string
  label: string
  kind: 'bar' | 'line'
  /** 같은 값끼리 쌓는다 (막대만) */
  stackId?: string
}

export type TrendRow = { key: string } & Record<string, number | string>

type Props = {
  rows: TrendRow[]
  /** 최대 3개 — 색 순서가 곧 계열 순서다 */
  series: TrendSeries[]
  /** 값 표기 ("41,150원", "12건") — 축·툴팁·표가 같은 표기를 쓴다 */
  formatValue: (value: number) => string
  /** 축 눈금은 짧게 ("4만") */
  formatAxis?: (value: number) => string
  /** 칸 키(YYYY-MM-DD) → "12.9" */
  formatKey: (key: string) => string
  ariaLabel: string
  height?: number
}

function LegendKey({ kind, color }: { kind: TrendSeries['kind']; color: string }) {
  return kind === 'line' ? (
    <span className="inline-block h-0.5 w-3 rounded-full" style={{ background: color }} />
  ) : (
    <span className="inline-block size-2.5 rounded-[2px]" style={{ background: color }} />
  )
}

/**
 * 기간 추이 — 막대(쌓기 가능) + 선, **축은 하나** (단위가 다른 값은 화면에서 보기 전환으로 나눈다).
 * 계열이 둘 이상이면 범례, 마우스를 올리면 그 칸의 모든 계열 값. 빈 칸은 0.
 * 2·3번 색은 흰 바탕 대비가 낮아 '표로 보기'를 늘 함께 둔다.
 */
export function TrendChart({
  rows,
  series,
  formatValue,
  formatAxis = formatCompactNumber,
  formatKey,
  ariaLabel,
  height = 240,
}: Props) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const colorOf = (index: number) => SERIES_COLORS[index] ?? SERIES_COLORS[0]
  const valueOf = (row: TrendRow, key: string) => Number(row[key] ?? 0) || 0

  // 쌓인 막대는 맨 위 칸만 끝을 둥글게
  const lastInStack = new Map<string, string>()
  for (const s of series) {
    if (s.kind === 'bar' && s.stackId) lastInStack.set(s.stackId, s.key)
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {series.length > 1 ? (
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-secondary">
            {series.map((s, index) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <LegendKey kind={s.kind} color={colorOf(index)} />
                {s.label}
              </li>
            ))}
          </ul>
        ) : (
          <span />
        )}
        <SegmentedControl
          aria-label="보기 방식"
          value={view}
          onChange={setView}
          options={[
            { value: 'chart', label: '차트' },
            { value: 'table', label: '표' },
          ]}
        />
      </div>

      {view === 'chart' ? (
        <div role="img" aria-label={ariaLabel} style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={rows}
              margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
              barGap={2}
              barCategoryGap="30%"
            >
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="key"
                tickFormatter={formatKey}
                tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: 'var(--chart-grid)' }}
                minTickGap={12}
              />
              <YAxis
                tickFormatter={formatAxis}
                tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={52}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--bg)', opacity: 0.6 }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="rounded-ds-sm border border-border bg-surface px-3 py-2 shadow-ds-md">
                      <p className="mb-1 text-caption text-text-tertiary">
                        {formatKey(String(label))}
                      </p>
                      <ul className="flex flex-col gap-0.5">
                        {series.map((s, index) => {
                          const item = payload.find(
                            (p) => p.dataKey === s.key,
                          )
                          return (
                            <li key={s.key} className="flex items-center gap-2 text-sm">
                              <span
                                className="inline-block h-0.5 w-3 rounded-full"
                                style={{ background: colorOf(index) }}
                              />
                              <span className="font-semibold tabular-nums text-text">
                                {formatValue(Number(item?.value ?? 0))}
                              </span>
                              <span className="text-text-secondary">{s.label}</span>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ) : null
                }
              />
              {series.map((s, index) =>
                s.kind === 'bar' ? (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    stackId={s.stackId}
                    fill={colorOf(index)}
                    maxBarSize={24}
                    // 쌓인 칸 사이 2px 틈 (바탕색)
                    stroke={s.stackId ? 'var(--surface)' : undefined}
                    strokeWidth={s.stackId ? 2 : 0}
                    radius={
                      !s.stackId || lastInStack.get(s.stackId) === s.key
                        ? [4, 4, 0, 0]
                        : 0
                    }
                    isAnimationActive={false}
                  />
                ) : (
                  <Line
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    type="monotone"
                    stroke={colorOf(index)}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dot={false}
                    activeDot={{ r: 4, stroke: 'var(--surface)', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                ),
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="max-h-[320px] overflow-auto">
          <DataTable
            rows={rows}
            rowKey={(row) => row.key}
            columns={[
              {
                key: 'key',
                header: '기간',
                render: (row) => formatKey(row.key),
              },
              ...series.map((s) => ({
                key: s.key,
                header: s.label,
                align: 'right' as const,
                render: (row: TrendRow) => formatValue(valueOf(row, s.key)),
              })),
            ]}
          />
        </div>
      )}
    </div>
  )
}
