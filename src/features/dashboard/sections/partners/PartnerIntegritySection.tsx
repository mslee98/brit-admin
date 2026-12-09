import { Badge, SignalList, WidgetCard, type SignalItem } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  integrityCheckLabel,
} from '@/features/dashboard/lib/dashboardCopy'
import { usePartnerIntegrity } from '@/features/dashboard/lib/partnerQueries'
import { partnerExchangeTypeLabel } from '@/features/partners/lib/partnersCopy'
import type { PartnerIntegrityCheck } from '@/shared/types/dashboard'

/** 전환 건을 가리키는 감시는 업체 전환 탭, 정책을 가리키는 감시는 수수료 탭으로 */
const EXCHANGE_CHECKS = new Set(['FEE_MISSING', 'CALC_MISMATCH'])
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
      ? `/partners/${first.partnerId}?tab=${EXCHANGE_CHECKS.has(check.id) ? 'exchanges' : 'fees'}`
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
