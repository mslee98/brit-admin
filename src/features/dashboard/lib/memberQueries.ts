import { DASHBOARD_QUERY_ROOT, dashboardQueryOptions } from '@/features/dashboard/lib/dashboardQuery'
import { dashboardsApi } from '@/shared/api/dashboards'
import type {
  DashboardPeriodParams,
  DashboardSeriesParams,
  MemberTopRank,
} from '@/shared/types/dashboard'
import { useQuery } from '@tanstack/react-query'

/** 회원 대시보드 쿼리 — 같은 키는 영역끼리 한 번만 받는다 */
const root = [DASHBOARD_QUERY_ROOT, 'members'] as const

/** 상위 회원 표 줄 수 */
const TOP_LIMIT = 10

export function useMemberSummary(params: DashboardPeriodParams) {
  return useQuery({
    queryKey: [...root, 'summary', params],
    queryFn: () => dashboardsApi.getMemberSummary(params),
    ...dashboardQueryOptions,
  })
}

export function useMemberLive() {
  return useQuery({
    queryKey: [...root, 'live'],
    queryFn: () => dashboardsApi.getMemberLive(),
    ...dashboardQueryOptions,
  })
}

export function useMemberHealth(params: DashboardPeriodParams) {
  return useQuery({
    queryKey: [...root, 'health', params],
    queryFn: () => dashboardsApi.getMemberHealth(params),
    ...dashboardQueryOptions,
  })
}

export function useMemberBreakdowns(params: DashboardPeriodParams) {
  return useQuery({
    queryKey: [...root, 'breakdowns', params],
    queryFn: () => dashboardsApi.getMemberBreakdowns(params),
    ...dashboardQueryOptions,
  })
}

export function useMemberSeries(params: DashboardSeriesParams) {
  return useQuery({
    queryKey: [...root, 'series', params],
    queryFn: () => dashboardsApi.getMemberSeries(params),
    ...dashboardQueryOptions,
  })
}

export function useMemberTop(params: DashboardPeriodParams, rank: MemberTopRank) {
  return useQuery({
    queryKey: [...root, 'top', params, rank],
    queryFn: () => dashboardsApi.getMemberTop({ ...params, rank, limit: TOP_LIMIT }),
    ...dashboardQueryOptions,
  })
}
