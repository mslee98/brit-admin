import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { dashboardsHttpApi } from '@/shared/api/dashboards.http'
import { dashboardsMockApi } from '@/shared/api/dashboards.mock'
import type {
  DashboardPeriodParams,
  DashboardSeriesParams,
  MemberTopRank,
  PartnerRankingSort,
} from '@/shared/types/dashboard'

const impl = () => (mockApiEnabled() ? dashboardsMockApi : dashboardsHttpApi)

/** 어드민 대시보드 (회원 M1~M6 · 업체 P1~P7·P9) — 읽기 전용 집계 */
export const dashboardsApi = {
  getMemberSummary: (params: DashboardPeriodParams) =>
    impl().getMemberSummary(params),
  getMemberLive: () => impl().getMemberLive(),
  getMemberHealth: (params: DashboardPeriodParams) =>
    impl().getMemberHealth(params),
  getMemberBreakdowns: (params: DashboardPeriodParams) =>
    impl().getMemberBreakdowns(params),
  getMemberSeries: (params: DashboardSeriesParams) =>
    impl().getMemberSeries(params),
  getMemberTop: (
    params: DashboardPeriodParams & { rank: MemberTopRank; limit?: number },
  ) => impl().getMemberTop(params),
  getPartnerSummary: (params: DashboardPeriodParams & { partnerId?: string }) =>
    impl().getPartnerSummary(params),
  getPartnerIntegrity: () => impl().getPartnerIntegrity(),
  getPartnerReceivables: () => impl().getPartnerReceivables(),
  getPartnerJobs: () => impl().getPartnerJobs(),
  getPartnerSeries: (params: DashboardSeriesParams & { partnerId?: string }) =>
    impl().getPartnerSeries(params),
  getPartnerRanking: (
    params: DashboardPeriodParams & { sort?: PartnerRankingSort },
  ) => impl().getPartnerRanking(params),
  getPartnerLimitedPolicies: (params: DashboardPeriodParams) =>
    impl().getPartnerLimitedPolicies(params),
}
