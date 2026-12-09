import { PartnerDashboardGate } from '@/features/dashboard/PartnerDashboardGate'

/** 업체 대시보드 `/dashboard/partners` — 리더·SYS_ADMIN */
export function PartnerDashboardPage() {
  return (
    <PartnerDashboardGate>
      <div className="flex flex-col gap-4" />
    </PartnerDashboardGate>
  )
}
