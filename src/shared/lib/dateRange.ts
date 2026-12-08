/** 목록 기간 조건 — 날짜는 `YYYY-MM-DD`(브라우저 현지 날짜), 비우면 제한 없음 */
export type DateRange = { from: string; to: string }

function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** Date → `<input type="date">` 값 (현지 날짜) */
export function toDateInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d)
  next.setDate(next.getDate() + days)
  return next
}

export type DatePresetId = 'today' | 'yesterday' | 'week' | 'thisMonth' | 'lastMonth'

/** 빠른 선택 — '최근 7일'은 오늘 포함 7일 */
export const DATE_PRESETS: Array<{
  id: DatePresetId
  label: string
  range: (today: Date) => DateRange
}> = [
  {
    id: 'today',
    label: '오늘',
    range: (t) => ({ from: toDateInput(t), to: toDateInput(t) }),
  },
  {
    id: 'yesterday',
    label: '어제',
    range: (t) => {
      const y = toDateInput(addDays(t, -1))
      return { from: y, to: y }
    },
  },
  {
    id: 'week',
    label: '최근 7일',
    range: (t) => ({ from: toDateInput(addDays(t, -6)), to: toDateInput(t) }),
  },
  {
    id: 'thisMonth',
    label: '이번 달',
    range: (t) => ({
      from: toDateInput(new Date(t.getFullYear(), t.getMonth(), 1)),
      to: toDateInput(t),
    }),
  },
  {
    id: 'lastMonth',
    label: '지난달',
    range: (t) => ({
      from: toDateInput(new Date(t.getFullYear(), t.getMonth() - 1, 1)),
      to: toDateInput(new Date(t.getFullYear(), t.getMonth(), 0)),
    }),
  },
]

/** 지금 범위와 같은 빠른 선택 (없으면 null) */
export function matchPreset(range: DateRange, today = new Date()): DatePresetId | null {
  const hit = DATE_PRESETS.find((preset) => {
    const r = preset.range(today)
    return r.from === range.from && r.to === range.to
  })
  return hit?.id ?? null
}

/**
 * API `createdFrom`·`createdTo`(ISO8601, 양끝 포함)로 바꾼다.
 * 끝 날짜는 그날 23:59:59.999까지 — 현지 시각 기준.
 */
export function dateRangeToApi(range: DateRange): {
  createdFrom?: string
  createdTo?: string
} {
  return {
    createdFrom: range.from
      ? new Date(`${range.from}T00:00:00`).toISOString()
      : undefined,
    createdTo: range.to
      ? new Date(`${range.to}T23:59:59.999`).toISOString()
      : undefined,
  }
}

/** mock 목록용 — 서버와 같게 `createdFrom <= createdAt <= createdTo` */
export function inCreatedRange(
  createdAt: string,
  params: { createdFrom?: string; createdTo?: string },
): boolean {
  const t = new Date(createdAt).getTime()
  if (params.createdFrom && t < new Date(params.createdFrom).getTime()) return false
  if (params.createdTo && t > new Date(params.createdTo).getTime()) return false
  return true
}

/** Date → `<input type="datetime-local">` 값 (현지 시각, 분 단위) */
export function toDateTimeInput(d: Date): string {
  return `${toDateInput(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
