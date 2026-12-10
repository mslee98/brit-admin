import { DASHBOARD_QUERY_ROOT, dashboardQueryOptions } from '@/features/dashboard/lib/dashboardQuery'
import { dashboardsApi } from '@/shared/api/dashboards'
import type {
  DashboardPeriodParams,
  DashboardSeriesParams,
  PartnerRankingSort,
} from '@/shared/types/dashboard'
import { useQuery } from '@tanstack/react-query'

/** 업체 대시보드 쿼리 — 같은 키는 영역끼리 한 번만 받는다 (요약은 ①②⑦이 함께 쓴다) */
const root = [DASHBOARD_QUERY_ROOT, 'partners'] as const

export function usePartnerSummary(params: DashboardPeriodParams) {
  return useQuery({
    queryKey: [...root, 'summary', params],
    queryFn: () => dashboardsApi.getPartnerSummary(params),
    ...dashboardQueryOptions,
  })
}

export function usePartnerReceivables() {
  return useQuery({
    queryKey: [...root, 'receivables'],
    queryFn: () => dashboardsApi.getPartnerReceivables(),
    ...dashboardQueryOptions,
  })
}

export function usePartnerJobs() {
  return useQuery({
    queryKey: [...root, 'jobs'],
    queryFn: () => dashboardsApi.getPartnerJobs(),
    ...dashboardQueryOptions,
  })
}

export function usePartnerIntegrity() {
  return useQuery({
    queryKey: [...root, 'integrity'],
    queryFn: () => dashboardsApi.getPartnerIntegrity(),
    ...dashboardQueryOptions,
  })
}

export function usePartnerSeries(params: DashboardSeriesParams) {
  return useQuery({
    queryKey: [...root, 'series', params],
    queryFn: () => dashboardsApi.getPartnerSeries(params),
    ...dashboardQueryOptions,
  })
}

export function usePartnerRanking(
  params: DashboardPeriodParams,
  sort: PartnerRankingSort,
) {
  return useQuery({
    queryKey: [...root, 'ranking', params, sort],
    queryFn: () => dashboardsApi.getPartnerRanking({ ...params, sort }),
    ...dashboardQueryOptions,
  })
}

export function usePartnerLimitedPolicies(params: DashboardPeriodParams) {
  return useQuery({
    queryKey: [...root, 'limited-policies', params],
    queryFn: () => dashboardsApi.getPartnerLimitedPolicies(params),
    ...dashboardQueryOptions,
  })
}
