import { EmptyState } from '@/design-system'
import { dashboardLabels } from '@/features/dashboard/lib/dashboardCopy'
import { canViewPartnerDashboard } from '@/shared/auth/session'
import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'

/** 업체 대시보드는 리더·SYS_ADMIN만 — 주소로 바로 들어와도 403 오류 대신 안내 */
export function PartnerDashboardGate({ children }: { children: ReactNode }) {
  if (!canViewPartnerDashboard()) {
    return (
      <EmptyState
        icon={<Lock size={28} strokeWidth={1.5} />}
        title={dashboardLabels.partnerForbiddenTitle}
        description={dashboardLabels.partnerForbiddenDescription}
      />
    )
  }
  return <>{children}</>
}
