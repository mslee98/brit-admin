import { SplitRow } from '@/features/dashboard/components/SplitRow'
import { MemberBreakdownSection } from '@/features/dashboard/sections/members/MemberBreakdownSection'
import { MemberFunnelSection } from '@/features/dashboard/sections/members/MemberFunnelSection'
import { MemberHealthSection } from '@/features/dashboard/sections/members/MemberHealthSection'
import { MemberKpiSection } from '@/features/dashboard/sections/members/MemberKpiSection'
import { MemberLiveSection } from '@/features/dashboard/sections/members/MemberLiveSection'
import { MemberTopSection } from '@/features/dashboard/sections/members/MemberTopSection'
import { MemberTrendSection } from '@/features/dashboard/sections/members/MemberTrendSection'

/**
 * 회원 대시보드 `/dashboard/members` — 활성 관리자 전원.
 * ① 핵심 수치 → ② 지금 → ④③ 추이·문제 신호 → ⑥⑤ 사유·퍼널 → ⑦ 회원 상위.
 * 영역마다 따로 불러와 하나가 실패해도 나머지는 보인다.
 */
export function MemberDashboardPage() {
  return (
    <div className="flex flex-col gap-4">
      <MemberKpiSection />
      <MemberLiveSection />
      <SplitRow left={<MemberTrendSection />} right={<MemberHealthSection />} />
      <SplitRow left={<MemberBreakdownSection />} right={<MemberFunnelSection />} />
      <MemberTopSection />
    </div>
  )
}
