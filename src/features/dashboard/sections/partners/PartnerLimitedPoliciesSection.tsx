import { Badge, DataTable, WidgetCard } from '@/design-system'
import { ScrollX } from '@/features/dashboard/components/ScrollX'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { dashboardLabels } from '@/features/dashboard/lib/dashboardCopy'
import { formatWon } from '@/features/dashboard/lib/format'
import { usePartnerLimitedPolicies } from '@/features/dashboard/lib/partnerQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import {
  formatFeeRateBps,
  partnerExchangeTypeLabel,
} from '@/features/partners/lib/partnersCopy'
import { computeDelta } from '@/shared/lib/delta'
import type { LimitedPolicyItem } from '@/shared/types/dashboard'
import { useNavigate } from 'react-router-dom'

function contractText(item: LimitedPolicyItem): string {
  const entries = Object.entries(item.contractRates) as Array<
    ['CHARGE' | 'REDEEM', number | null]
  >
  if (entries.length === 0) return '없음'
  if (entries.length === 1) {
    const [, bps] = entries[0]
    return bps == null ? '없음' : formatFeeRateBps(bps)
  }
  return entries
    .map(
      ([target, bps]) =>
        `${partnerExchangeTypeLabel(target)} ${bps == null ? '없음' : formatFeeRateBps(bps)}`,
    )
    .join(' · ')
}

/** 효과(참고) — 정책 기간 원금 vs 바로 앞 같은 길이. 인과가 아니다 */
function effectText(item: LimitedPolicyItem): string {
  const delta = computeDelta(item.effect.during.amount, item.effect.before.amount)
  if (!delta) return '비교 없음'
  const arrow = delta.direction === 'up' ? '▲' : delta.direction === 'down' ? '▼' : '–'
  return `원금 ${arrow} ${delta.text}`
}

/** ⑤ 기간 한정 정책 — 적용 요율(아래 계약 요율), 남은 날, 비용(할인), 효과(참고) */
export function PartnerLimitedPoliciesSection() {
  const period = useDashboardPeriodContext()
  const limited = usePartnerLimitedPolicies(period.params)
  const navigate = useNavigate()

  return (
    <WidgetCard title="기간 한정 정책" description="이 기간과 겹치는 정책 · 사유는 행에 마우스를 올려 보세요" fill>
      <SectionState query={limited} skeletonHeight={200}>
        {(data) => (
          <ScrollX minWidth="32rem">
            <DataTable
              rows={data.items}
              rowKey={(row) => row.policyId}
              onRowClick={(row) => navigate(`/partners/${row.partnerId}?tab=fees`)}
              empty={<p className="py-6 text-center text-sm text-text-tertiary">{dashboardLabels.noData}</p>}
              columns={[
                {
                  key: 'partner',
                  header: '업체 · 대상',
                  render: (row) => (
                    <span className="whitespace-nowrap" title={row.reason ?? '사유 기록 없음'}>
                      {row.partnerName}{' '}
                      <span className="text-text-tertiary">{partnerExchangeTypeLabel(row.target)}</span>
                    </span>
                  ),
                },
                {
                  key: 'rate',
                  header: '적용 요율',
                  render: (row) => (
                    <span className="whitespace-nowrap tabular-nums">
                      {formatFeeRateBps(row.rateBps)}
                      <span className="block text-caption text-text-tertiary">
                        계약 {contractText(row)}
                      </span>
                    </span>
                  ),
                },
                {
                  key: 'remaining',
                  header: '남은 날',
                  align: 'right',
                  render: (row) => (
                    <span className="whitespace-nowrap">
                      {row.remainingDays > 0 ? `${row.remainingDays}일` : '끝남'}
                    </span>
                  ),
                },
                {
                  key: 'cost',
                  header: '비용(할인)',
                  align: 'right',
                  render: (row) => (
                    <span
                      className="whitespace-nowrap"
                      title={row.unknownCount > 0 ? `할인을 셀 수 없는 건 ${row.unknownCount}건` : undefined}
                    >
                      {formatWon(row.cost)}
                      {row.unknownCount > 0 ? <span className="text-text-tertiary"> +?</span> : null}
                    </span>
                  ),
                },
                {
                  key: 'effect',
                  header: '효과',
                  hideWhenNarrow: true,
                  render: (row) => (
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <Badge>{dashboardLabels.reference}</Badge>
                      <span className="text-text-secondary">{effectText(row)}</span>
                    </span>
                  ),
                },
              ]}
            />
          </ScrollX>
        )}
      </SectionState>
    </WidgetCard>
  )
}
