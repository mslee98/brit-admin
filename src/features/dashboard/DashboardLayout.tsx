import {
  DataNotice,
  PageHeader,
  SampleBadge,
  Tabs,
} from '@/design-system'
import { PeriodPicker } from '@/features/dashboard/components/PeriodPicker'
import { dashboardLabels } from '@/features/dashboard/lib/dashboardCopy'
import { DASHBOARD_QUERY_ROOT } from '@/features/dashboard/lib/dashboardQuery'
import { useDashboardPeriod } from '@/features/dashboard/lib/period'
import { useMockApi } from '@/shared/api/types'
import { canViewPartnerDashboard } from '@/shared/auth/session'
import { formatTime } from '@/shared/lib/utils'
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'

type TabId = 'members' | 'partners'

/** 영역 쿼리 중 가장 최근에 받은 시각 — 갱신 중 표시와 함께 */
function useLatestUpdate() {
  const queryClient = useQueryClient()
  const fetching = useIsFetching({ queryKey: [DASHBOARD_QUERY_ROOT] })
  // fetching이 바뀔 때마다 다시 계산한다 (받기가 끝나면 시각이 바뀐다)
  const latest = useMemo(() => {
    void fetching
    const times = queryClient
      .getQueryCache()
      .findAll({ queryKey: [DASHBOARD_QUERY_ROOT] })
      .map((query) => query.state.dataUpdatedAt)
    const max = Math.max(0, ...times)
    return max > 0 ? new Date(max).toISOString() : null
  }, [queryClient, fetching])
  return { latest, fetching: fetching > 0 }
}

/**
 * 대시보드 공통 머리줄 — 제목·회원/업체 탭·기간·집계 시각.
 * 기간은 주소에 있어 탭을 바꿔도 그대로다.
 */
export function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const period = useDashboardPeriod()
  const { latest, fetching } = useLatestUpdate()
  const mock = useMockApi()

  const active: TabId = location.pathname.startsWith('/dashboard/partners')
    ? 'partners'
    : 'members'
  const tabs = [
    { id: 'members', label: dashboardLabels.tabMembers },
    ...(canViewPartnerDashboard()
      ? [{ id: 'partners', label: dashboardLabels.tabPartners }]
      : []),
  ]

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={dashboardLabels.pageTitle}
        actions={
          <span className="text-caption tabular-nums text-text-tertiary">
            {[
              fetching ? '불러오는 중…' : latest ? `집계 ${formatTime(latest)}` : null,
              dashboardLabels.refreshHint,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        }
      />
      {mock ? (
        <DataNotice className="flex items-center gap-2">
          <SampleBadge />
          {dashboardLabels.mockNotice}
        </DataNotice>
      ) : null}
      <Tabs
        items={tabs}
        value={active}
        onChange={(id) => navigate(`/dashboard/${id}${period.search}`)}
        className="mb-4"
      />
      <div className="mb-5">
        <PeriodPicker state={period} />
      </div>
      <Outlet context={period} />
    </div>
  )
}
