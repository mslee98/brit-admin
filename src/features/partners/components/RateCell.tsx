import { formatFeeRateBps } from '@/features/partners/lib/partnersCopy'
import { formatDateTime } from '@/shared/lib/utils'
import type { PartnerRate } from '@/shared/types/dashboard'

function shortDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getMonth() + 1}.${d.getDate()}`
}

/**
 * 지금 적용 중인 요율 한 칸 — 기간 한정이면 `[~12.31]`, 마우스를 올리면 끝난 뒤 요율.
 * 정책이 없으면 '정책 없음'. 표준 요율 같은 비교 숫자는 두지 않는다 (실제 적용 요율만).
 */
export function RateCell({ rate }: { rate: PartnerRate | null }) {
  if (!rate) {
    return (
      <span className="whitespace-nowrap text-text-tertiary">
        {formatFeeRateBps(null)}
      </span>
    )
  }
  const fixed = rate.fixedFee !== '0' ? ` + ${Number(rate.fixedFee).toLocaleString('ko-KR')}원` : ''
  const title = rate.limited
    ? [
        rate.effectiveTo ? `${formatDateTime(rate.effectiveTo)}까지` : null,
        rate.contractRateBps != null
          ? `계약 요율 ${formatFeeRateBps(rate.contractRateBps)}`
          : '계약 정책 없음',
        rate.afterRateBps != null
          ? `끝난 뒤 ${formatFeeRateBps(rate.afterRateBps)}`
          : '끝난 뒤 적용 정책 없음',
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined
  return (
    <span className="whitespace-nowrap tabular-nums" title={title}>
      {formatFeeRateBps(rate.rateBps)}
      {fixed}
      {rate.limited && rate.effectiveTo ? (
        <span className="ml-1 text-caption text-text-tertiary">
          [~{shortDate(rate.effectiveTo)}]
        </span>
      ) : null}
    </span>
  )
}
