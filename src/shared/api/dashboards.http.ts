import { httpRequest } from '@/shared/api/httpClient'
import type {
  DashboardPeriodParams,
  DashboardSeriesParams,
  MemberDashboardBreakdowns,
  MemberDashboardHealth,
  MemberDashboardLive,
  MemberDashboardSeries,
  MemberDashboardSummary,
  MemberDashboardTop,
  MemberTopRank,
  PartnerDashboardIntegrity,
  PartnerDashboardJobs,
  PartnerDashboardLimitedPolicies,
  PartnerDashboardRanking,
  PartnerDashboardReceivables,
  PartnerDashboardSeries,
  PartnerDashboardSummary,
  PartnerRankingSort,
} from '@/shared/types/dashboard'

function buildQuery(
  params: Record<string, string | number | undefined>,
): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    sp.set(key, String(value))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

function periodQuery(params: DashboardPeriodParams) {
  return {
    period: params.period,
    date: params.period === 'ALL' ? undefined : params.date,
  }
}

const MEMBERS = '/admin/dashboards/members'
const PARTNERS = '/admin/dashboards/partners'

export const dashboardsHttpApi = {
  getMemberSummary(params: DashboardPeriodParams) {
    return httpRequest<MemberDashboardSummary>(
      `${MEMBERS}/summary${buildQuery(periodQuery(params))}`,
    )
  },

  getMemberLive() {
    return httpRequest<MemberDashboardLive>(`${MEMBERS}/live`)
  },

  getMemberHealth(params: DashboardPeriodParams) {
    return httpRequest<MemberDashboardHealth>(
      `${MEMBERS}/health${buildQuery(periodQuery(params))}`,
    )
  },

  getMemberBreakdowns(params: DashboardPeriodParams) {
    return httpRequest<MemberDashboardBreakdowns>(
      `${MEMBERS}/breakdowns${buildQuery(periodQuery(params))}`,
    )
  },

  getMemberSeries(params: DashboardSeriesParams) {
    return httpRequest<MemberDashboardSeries>(
      `${MEMBERS}/series${buildQuery(params)}`,
    )
  },

  getMemberTop(
    params: DashboardPeriodParams & { rank: MemberTopRank; limit?: number },
  ) {
    return httpRequest<MemberDashboardTop>(
      `${MEMBERS}/top${buildQuery({
        ...periodQuery(params),
        rank: params.rank,
        limit: params.limit,
      })}`,
    )
  },

  getPartnerSummary(params: DashboardPeriodParams & { partnerId?: string }) {
    return httpRequest<PartnerDashboardSummary>(
      `${PARTNERS}/summary${buildQuery({
        ...periodQuery(params),
        partnerId: params.partnerId,
      })}`,
    )
  },

  getPartnerIntegrity() {
    return httpRequest<PartnerDashboardIntegrity>(`${PARTNERS}/integrity`)
  },

  getPartnerReceivables() {
    return httpRequest<PartnerDashboardReceivables>(`${PARTNERS}/receivables`)
  },

  getPartnerJobs() {
    return httpRequest<PartnerDashboardJobs>(`${PARTNERS}/jobs`)
  },

  getPartnerSeries(params: DashboardSeriesParams & { partnerId?: string }) {
    return httpRequest<PartnerDashboardSeries>(
      `${PARTNERS}/series${buildQuery(params)}`,
    )
  },

  getPartnerRanking(
    params: DashboardPeriodParams & { sort?: PartnerRankingSort },
  ) {
    return httpRequest<PartnerDashboardRanking>(
      `${PARTNERS}/ranking${buildQuery({
        ...periodQuery(params),
        sort: params.sort,
      })}`,
    )
  },

  getPartnerLimitedPolicies(params: DashboardPeriodParams) {
    return httpRequest<PartnerDashboardLimitedPolicies>(
      `${PARTNERS}/limited-policies${buildQuery(periodQuery(params))}`,
    )
  },
}
