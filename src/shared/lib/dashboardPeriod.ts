import type {
  DashboardBucket,
  DashboardPeriod,
  DashboardSeriesParams,
} from '@/shared/types/dashboard'

/**
 * 대시보드 기간 계산 — 날짜는 모두 `YYYY-MM-DD` KST 달력 날짜.
 * 서버 `kstRange`와 같은 규칙: 주는 월요일 시작, 끝 날짜 포함.
 * 날짜 문자열을 UTC 자정으로 읽어 계산하므로 브라우저 시간대와 무관하다.
 */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function parse(date: string): Date {
  return new Date(`${date}T00:00:00Z`)
}

function format(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** 지금 KST 날짜 */
export function todayKst(now: Date = new Date()): string {
  return format(new Date(now.getTime() + KST_OFFSET_MS))
}

export function addDays(date: string, days: number): string {
  return format(new Date(parse(date).getTime() + days * DAY_MS))
}

function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`
}

function monthEnd(date: string): string {
  const d = parse(monthStart(date))
  return format(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))
}

function addMonths(date: string, months: number): string {
  const d = parse(monthStart(date))
  return format(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)))
}

function weekStart(date: string): string {
  const mondayOffset = (parse(date).getUTCDay() + 6) % 7
  return addDays(date, -mondayOffset)
}

export type PeriodBounds = { from: string | null; to: string }

/** 그 날을 포함하는 기간 — `ALL`은 처음부터 오늘까지 */
export function periodBounds(
  period: DashboardPeriod,
  date: string,
  today: string = todayKst(),
): PeriodBounds {
  switch (period) {
    case 'ALL':
      return { from: null, to: today }
    case 'MONTH':
      return { from: monthStart(date), to: monthEnd(date) }
    case 'WEEK': {
      const from = weekStart(date)
      return { from, to: addDays(from, 6) }
    }
    case 'DAY':
      return { from: date, to: date }
  }
}

/** 바로 앞 같은 단위 기간 — `ALL`은 비교 없음 */
export function previousBounds(
  period: DashboardPeriod,
  date: string,
): { from: string; to: string } | null {
  switch (period) {
    case 'ALL':
      return null
    case 'MONTH': {
      const prev = addMonths(date, -1)
      return { from: prev, to: monthEnd(prev) }
    }
    case 'WEEK': {
      const from = addDays(weekStart(date), -7)
      return { from, to: addDays(from, 6) }
    }
    case 'DAY': {
      const prev = addDays(date, -1)
      return { from: prev, to: prev }
    }
  }
}

/** 기간이 아직 끝나지 않았다 (오늘 포함) */
export function isPartial(
  period: DashboardPeriod,
  date: string,
  today: string = todayKst(),
): boolean {
  return periodBounds(period, date, today).to >= today
}

/**
 * ◀ ▶ 이동 — 이동한 기간의 첫 날을 돌려준다.
 * 첫 날은 오늘을 포함하는 기간에서도 오늘 이전이라 미래 날짜 오류가 나지 않는다.
 */
export function shiftPeriod(
  period: Exclude<DashboardPeriod, 'ALL'>,
  date: string,
  direction: -1 | 1,
): string {
  switch (period) {
    case 'MONTH':
      return addMonths(date, direction)
    case 'WEEK':
      return addDays(weekStart(date), direction * 7)
    case 'DAY':
      return addDays(date, direction)
  }
}

/** 추이 칸 수 — 일은 앞뒤 맥락이 보이게 최근 14일, 누적은 최근 12달 */
const DAY_CONTEXT_DAYS = 14
const ALL_CONTEXT_MONTHS = 12

/** 기간 → 추이 요청 (bucket·from·to). 서버 칸 수 상한(일 92) 안에 든다 */
export function seriesParamsFor(
  period: DashboardPeriod,
  date: string,
  today: string = todayKst(),
): DashboardSeriesParams {
  if (period === 'ALL') {
    return {
      bucket: 'MONTH',
      from: addMonths(today, -(ALL_CONTEXT_MONTHS - 1)),
      to: today,
    }
  }
  if (period === 'DAY') {
    return { bucket: 'DAY', from: addDays(date, -(DAY_CONTEXT_DAYS - 1)), to: date }
  }
  const bounds = periodBounds(period, date, today)
  // 진행 중 기간은 오늘까지만 — 미래 칸은 0으로만 채워져 추세를 흐린다
  const to = bounds.to > today ? today : bounds.to
  return { bucket: 'DAY', from: bounds.from ?? to, to }
}

/** 추이 칸 키 목록 (mock·빈 칸 채우기용) */
export function bucketKeys(
  bucket: DashboardBucket,
  from: string,
  to: string,
): string[] {
  const keys: string[] = []
  let cursor =
    bucket === 'MONTH' ? monthStart(from) : bucket === 'WEEK' ? weekStart(from) : from
  while (cursor <= to) {
    keys.push(cursor)
    cursor =
      bucket === 'MONTH'
        ? addMonths(cursor, 1)
        : addDays(cursor, bucket === 'WEEK' ? 7 : 1)
  }
  return keys
}
