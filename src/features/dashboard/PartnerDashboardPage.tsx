import { PartnerDashboardGate } from '@/features/dashboard/PartnerDashboardGate'
import { SplitRow } from '@/features/dashboard/components/SplitRow'
import { PartnerIntegritySection } from '@/features/dashboard/sections/partners/PartnerIntegritySection'
import { PartnerJobsSection } from '@/features/dashboard/sections/partners/PartnerJobsSection'
import { PartnerIntentsSection } from '@/features/dashboard/sections/partners/PartnerIntentsSection'
import { PartnerKpiSection } from '@/features/dashboard/sections/partners/PartnerKpiSection'
import { PartnerLimitedPoliciesSection } from '@/features/dashboard/sections/partners/PartnerLimitedPoliciesSection'
import { PartnerRankingSection } from '@/features/dashboard/sections/partners/PartnerRankingSection'
import { PartnerReceivablesSection } from '@/features/dashboard/sections/partners/PartnerReceivablesSection'
import { PartnerRevenueSection } from '@/features/dashboard/sections/partners/PartnerRevenueSection'
import { PartnerTrendSection } from '@/features/dashboard/sections/partners/PartnerTrendSection'

/**
 * 업체 대시보드 `/dashboard/partners` — 리더·SYS_ADMIN.
 * ① 수익 → ②③ 분해·감시 → ⑨ 지급 작업 이상 → ④⑦ 추이·전환율 → ⑥ 업체별 → ⑤⑧ 기간 한정·받을 돈.
 * 영역마다 따로 불러와 하나가 실패해도 나머지는 보인다.
 */
export function PartnerDashboardPage() {
  return (
    <PartnerDashboardGate>
      <div className="flex flex-col gap-4">
        <PartnerKpiSection />
        <SplitRow left={<PartnerRevenueSection />} right={<PartnerIntegritySection />} />
        <PartnerJobsSection />
        <SplitRow left={<PartnerTrendSection />} right={<PartnerIntentsSection />} />
        <PartnerRankingSection />
        {/* 표 열이 많아 반반으로 나누면 잘린다 — 한 줄씩 넓게 둔다 */}
        <PartnerLimitedPoliciesSection />
        <PartnerReceivablesSection />
      </div>
    </PartnerDashboardGate>
  )
}
