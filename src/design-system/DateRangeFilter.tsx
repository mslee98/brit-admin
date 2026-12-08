import {
  DATE_PRESETS,
  matchPreset,
  type DateRange,
} from '@/shared/lib/dateRange'
import { cn } from '@/shared/lib/utils'
import { Input } from './Form'
import { FilterChip } from './FilterChip'

type Props = {
  value: DateRange
  onChange: (next: DateRange) => void
  /** 라벨 — 무엇의 날짜인지 (기본 '기간') */
  label?: string
  className?: string
}

/**
 * 목록 조회 조건의 첫 항목 — 라벨 + 시작~끝 날짜 + 빠른 선택.
 * 시작이 끝보다 늦어지면 다른 쪽을 같은 날로 맞춘다. 둘 다 비우면 전체 기간.
 */
export function DateRangeFilter({
  value,
  onChange,
  label = '기간',
  className,
}: Props) {
  const preset = matchPreset(value)

  function setFrom(from: string) {
    onChange({ from, to: value.to && from && from > value.to ? from : value.to })
  }
  function setTo(to: string) {
    onChange({ from: value.from && to && to < value.from ? to : value.from, to })
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-[var(--space-2)]', className)}
    >
      <span className="text-label font-medium text-text-secondary">{label}</span>
      <div className="flex items-center gap-1">
        <Input
          type="date"
          aria-label={`${label} 시작`}
          value={value.from}
          max={value.to || undefined}
          onChange={(e) => setFrom(e.target.value)}
          className="w-[9.5rem]"
        />
        <span className="text-text-tertiary" aria-hidden>
          ~
        </span>
        <Input
          type="date"
          aria-label={`${label} 끝`}
          value={value.to}
          min={value.from || undefined}
          onChange={(e) => setTo(e.target.value)}
          className="w-[9.5rem]"
        />
      </div>
      <div className="flex flex-wrap items-center gap-1" aria-label="빠른 기간 선택">
        <FilterChip
          label="전체"
          active={!value.from && !value.to}
          onClick={() => onChange({ from: '', to: '' })}
        />
        {DATE_PRESETS.map((p) => (
          <FilterChip
            key={p.id}
            label={p.label}
            active={preset === p.id}
            onClick={() => onChange(p.range(new Date()))}
          />
        ))}
      </div>
    </div>
  )
}
