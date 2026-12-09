import {
  addDays,
  isPartial,
  periodBounds,
  seriesParamsFor,
  shiftPeriod,
  todayKst,
} from '@/shared/lib/dashboardPeriod'
import type {
  DashboardPeriod,
  DashboardPeriodParams,
} from '@/shared/types/dashboard'
import { useCallback, useMemo } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'

const PERIODS: DashboardPeriod[] = ['ALL', 'MONTH', 'WEEK', 'DAY']
const DEFAULT_PERIOD: DashboardPeriod = 'DAY'
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function parsePeriod(raw: string | null): DashboardPeriod {
  return PERIODS.includes(raw as DashboardPeriod)
    ? (raw as DashboardPeriod)
    : DEFAULT_PERIOD
}

/** 주소의 날짜 — 없거나 형식이 틀리거나 미래면 오늘 */
function parseDate(raw: string | null, today: string): string {
  if (!raw || !DATE_PATTERN.test(raw) || raw > today) return today
  return raw
}

/**
 * 대시보드 기간을 주소(`?period=WEEK&date=2026-12-09`)에 둔다.
 * 회원↔업체 탭을 바꿔도, 새로고침·링크 공유해도 같은 기간이 열린다.
 * 다른 쿼리(`rank`·`sort` 등)는 그대로 둔다.
 */
export function useDashboardPeriod() {
  const [searchParams, setSearchParams] = useSearchParams()
  const today = todayKst()
  const period = parsePeriod(searchParams.get('period'))
  const date = parseDate(searchParams.get('date'), today)

  const write = useCallback(
    (next: { period: DashboardPeriod; date: string }) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          params.set('period', next.period)
          if (next.period === 'ALL' || next.date === todayKst()) {
            params.delete('date')
          } else {
            params.set('date', next.date)
          }
          if (next.period === DEFAULT_PERIOD && !params.has('date')) {
            params.delete('period')
          }
          return params
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  return useMemo(() => {
    const bounds = periodBounds(period, date, today)
    const canGoNext = period !== 'ALL' && bounds.to < today
    const params: DashboardPeriodParams =
      period === 'ALL' ? { period } : { period, date }
    return {
      period,
      date,
      today,
      params,
      bounds,
      partial: isPartial(period, date, today),
      canGoNext,
      series: seriesParamsFor(period, date, today),
      setPeriod: (nextPeriod: DashboardPeriod) =>
        write({ period: nextPeriod, date }),
      setDate: (nextDate: string) =>
        write({ period, date: parseDate(nextDate, today) }),
      shift: (direction: -1 | 1) => {
        if (period === 'ALL') return
        if (direction === 1 && !canGoNext) return
        write({ period, date: shiftPeriod(period, date, direction) })
      },
      /** 기간 쿼리만 — 탭 이동 링크에 붙인다 */
      search: (() => {
        const sp = new URLSearchParams()
        if (searchParams.get('period')) sp.set('period', period)
        if (searchParams.get('date')) sp.set('date', date)
        const q = sp.toString()
        return q ? `?${q}` : ''
      })(),
    }
  }, [period, date, today, write, searchParams])
}

export type DashboardPeriodState = ReturnType<typeof useDashboardPeriod>

/** 페이지·영역에서 머리줄(`DashboardLayout`) 기간을 읽는다 */
export function useDashboardPeriodContext(): DashboardPeriodState {
  return useOutletContext<DashboardPeriodState>()
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function parts(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return { y, m, d }
}

function shortDate(date: string): string {
  const { m, d } = parts(date)
  return `${m}.${d}`
}

/**
 * 몇째 주 — 그 주 목요일이 속한 달·순서 (12.7~12.13 → 12월 2주).
 * 월을 걸친 주도 한 달에만 속해 같은 주가 두 이름을 갖지 않는다.
 */
function weekOfMonth(monday: string) {
  const thursday = parts(addDays(monday, 3))
  return { y: thursday.y, m: thursday.m, n: Math.ceil(thursday.d / 7) }
}

/** 머리줄 기간 글자 — "2026년 12월 2주 (12.7 ~ 12.13)" */
export function periodLabel(
  period: DashboardPeriod,
  date: string,
  today: string = todayKst(),
): string {
  const bounds = periodBounds(period, date, today)
  switch (period) {
    case 'ALL':
      return `처음부터 오늘(${shortDate(today)})까지`
    case 'MONTH': {
      const { y, m } = parts(date)
      return `${y}년 ${m}월`
    }
    case 'WEEK': {
      const from = bounds.from ?? date
      const { y, m, n } = weekOfMonth(from)
      return `${y}년 ${m}월 ${n}주 (${shortDate(from)} ~ ${shortDate(bounds.to)})`
    }
    case 'DAY': {
      const { y, m, d } = parts(date)
      const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
      return `${y}년 ${m}월 ${d}일 (${weekday})`
    }
  }
}

/** 비교 대상 — 증감 옆 "직전 주 대비" */
export function comparisonLabel(period: DashboardPeriod): string | null {
  switch (period) {
    case 'ALL':
      return null
    case 'MONTH':
      return '직전 달'
    case 'WEEK':
      return '직전 주'
    case 'DAY':
      return '전날'
  }
}

/**
 * 목록 화면 링크용 날짜 범위 (`/trades?from&to`) — 누적은 끝만.
 * 진행 중 기간은 오늘까지 (목록 기간 필터는 미래를 받지 않아도 되게).
 */
export function listRangeQuery(state: DashboardPeriodState): string {
  const sp = new URLSearchParams()
  if (state.bounds.from) sp.set('from', state.bounds.from)
  sp.set('to', state.bounds.to > state.today ? state.today : state.bounds.to)
  return sp.toString()
}
