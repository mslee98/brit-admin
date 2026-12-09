import { Badge, Button, SegmentedControl } from '@/design-system'
import {
  dashboardLabels,
  PERIOD_OPTIONS,
} from '@/features/dashboard/lib/dashboardCopy'
import {
  comparisonLabel,
  periodLabel,
  type DashboardPeriodState,
} from '@/features/dashboard/lib/period'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'

/**
 * 기간 고르기 — 누적·월·주·일 + ◀ ▶ + 가운데 글자를 누르면 달력.
 * 미래로는 갈 수 없고, 누적은 화살표와 비교를 숨긴다.
 */
export function PeriodPicker({ state }: { state: DashboardPeriodState }) {
  const dateInputRef = useRef<HTMLInputElement>(null)
  const isAll = state.period === 'ALL'
  const comparison = comparisonLabel(state.period)

  function openCalendar() {
    const input = dateInputRef.current
    if (!input) return
    if (typeof input.showPicker === 'function') input.showPicker()
    else input.focus()
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-label font-medium text-text-secondary">기간</span>
      <SegmentedControl
        aria-label="기간 단위"
        value={state.period}
        options={PERIOD_OPTIONS}
        onChange={state.setPeriod}
      />

      <div className="flex items-center gap-1">
        {!isAll ? (
          <Button
            variant="ghost"
            size="sm"
            aria-label="이전 기간"
            onClick={() => state.shift(-1)}
          >
            <ChevronLeft size={16} />
          </Button>
        ) : null}

        <div className="relative">
          <button
            type="button"
            onClick={isAll ? undefined : openCalendar}
            disabled={isAll}
            className="rounded-ds-sm px-2 py-1 text-sm font-semibold tabular-nums text-text hover:bg-bg disabled:hover:bg-transparent"
            aria-label={isAll ? undefined : '날짜 고르기'}
          >
            {periodLabel(state.period, state.date, state.today)}
          </button>
          {!isAll ? (
            <input
              ref={dateInputRef}
              type="date"
              tabIndex={-1}
              aria-hidden
              value={state.date}
              max={state.today}
              onChange={(e) => e.target.value && state.setDate(e.target.value)}
              className="pointer-events-none absolute inset-0 opacity-0"
            />
          ) : null}
        </div>

        {!isAll ? (
          <Button
            variant="ghost"
            size="sm"
            aria-label="다음 기간"
            disabled={!state.canGoNext}
            onClick={() => state.shift(1)}
          >
            <ChevronRight size={16} />
          </Button>
        ) : null}
      </div>

      {state.partial && !isAll ? (
        <span title={dashboardLabels.inProgressHint}>
          <Badge tone="brand">{dashboardLabels.inProgress}</Badge>
        </span>
      ) : null}

      {comparison ? (
        <span className="text-caption text-text-tertiary">
          비교: {comparison}
        </span>
      ) : null}
    </div>
  )
}
