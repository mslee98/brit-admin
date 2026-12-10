import { Badge, SignalList, WidgetCard, type SignalItem } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  integrityCheckLabel,
} from '@/features/dashboard/lib/dashboardCopy'
import { usePartnerIntegrity } from '@/features/dashboard/lib/partnerQueries'
import { partnerExchangeTypeLabel } from '@/features/partners/lib/partnersCopy'
import type { PartnerIntegrityCheck } from '@/shared/types/dashboard'

/**
 * 감시가 가리키는 곳으로: 발생 행이 없는 건은 전환 탭, 발생 행 계산이 틀린 건은
 * 수수료 내역 탭, 정산 정책 확인은 정산 탭, 나머지(수수료 정책)는 수수료 탭.
 */
const CHECK_TABS: Record<string, string> = {
  FEE_MISSING: 'exchanges',
  CALC_MISMATCH: 'accruals',
  SETTLEMENT_POLICY_REVIEW: 'settlement',
}
const MAX_NAMES = 3

function toSignal(check: PartnerIntegrityCheck): SignalItem {
  const first = check.items[0]
  const names = check.items
    .slice(0, MAX_NAMES)
    .map((item) =>
      item.target
        ? `${item.partnerName} ${partnerExchangeTypeLabel(item.target)}`
        : item.partnerName,
    )
  const more = check.items.length - names.length
  return {
    id: check.id,
    level: check.count === 0 ? 'OK' : check.level,
    title: integrityCheckLabel(check.id),
    value: `${check.count.toLocaleString('ko-KR')}건`,
    detail: names.length
      ? `${names.join(' · ')}${more > 0 ? ` 외 ${more}곳` : ''}`
      : undefined,
    to: first
      ? `/partners/${first.partnerId}?tab=${CHECK_TABS[check.id] ?? 'fees'}`
      : undefined,
  }
}

/** ③ 수익 누락·정책 감시 — 기간과 관계없이 지금 값 */
export function PartnerIntegritySection() {
  const integrity = usePartnerIntegrity()
  return (
    <WidgetCard
      title="감시"
      description="수수료 누락·정책 공백"
      action={<Badge>{dashboardLabels.nowBasis}</Badge>}
      fill
    >
      <SectionState query={integrity} skeletonHeight={120}>
        {(data) => (
          <SignalList
            items={data.checks.map(toSignal)}
            hideOk
            allClearText={dashboardLabels.allClear}
            viewLabel={dashboardLabels.view}
          />
        )}
      </SectionState>
    </WidgetCard>
  )
}
