import { formatWon } from '@/features/dashboard/lib/format'
import type { PartnerDashboardSummary } from '@/shared/types/dashboard'

/**
 * ② 수익 분해 — 계약 요율로 받았을 수수료 = 발생 수수료 + 프로모션 할인.
 * 한 덩어리를 둘로 나눈 막대(파랑: 발생, 코랄: 할인)와 식 한 줄.
 * 할인을 셀 수 없는 건(계약 정책 없음)은 숨기지 않고 따로 적는다.
 */
export function RevenueWaterfall({
  fees,
}: {
  fees: PartnerDashboardSummary['fees']
}) {
  const accrued = Number(fees.accrued.value)
  const discount = Number(fees.promotionDiscount.value)
  const whole = Number(fees.contractBasis.value)
  const share = (part: number) => (whole > 0 ? (part / whole) * 100 : 0)

  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-text-secondary">
        <span>
          계약 기준 <strong className="text-text">{formatWon(fees.contractBasis.value)}</strong>
        </span>
        <span aria-hidden>−</span>
        <span>
          프로모션 할인 <strong className="text-text">{formatWon(fees.promotionDiscount.value)}</strong>
        </span>
        <span aria-hidden>=</span>
        <span>
          발생 <strong className="text-text">{formatWon(fees.accrued.value)}</strong>
        </span>
      </p>

      {whole > 0 ? (
        <div
          className="mt-3 flex h-7 gap-0.5"
          role="img"
          aria-label={`발생 ${formatWon(accrued)}, 할인 ${formatWon(discount)}`}
        >
          {accrued > 0 ? (
            <span
              className="flex items-center rounded-[var(--radius-xs)] bg-[var(--chart-1)] px-2 text-caption font-semibold text-[var(--text-on-color)]"
              style={{ width: `${share(accrued)}%` }}
              title={`발생 수수료 ${formatWon(accrued)}`}
            >
              {share(accrued) >= 15 ? `${Math.round(share(accrued))}%` : ''}
            </span>
          ) : null}
          {discount > 0 ? (
            <span
              className="flex items-center rounded-[var(--radius-xs)] bg-[var(--chart-2)] px-2 text-caption font-semibold text-text"
              style={{ width: `${share(discount)}%` }}
              title={`프로모션 할인 ${formatWon(discount)}`}
            >
              {share(discount) >= 15 ? `${Math.round(share(discount))}%` : ''}
            </span>
          ) : null}
        </div>
      ) : null}

      <ul className="mt-2 flex flex-wrap gap-x-4 text-caption text-text-secondary">
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[2px] bg-[var(--chart-1)]" />
          발생 수수료
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[2px] bg-[var(--chart-2)]" />
          프로모션 할인
        </li>
      </ul>

      <ul className="mt-3 flex flex-col gap-0.5 text-caption text-text-tertiary">
        <li>
          계약 정책이 없어 할인을 셀 수 없는 건{' '}
          {fees.promotionDiscountUnknown.count.toLocaleString('ko-KR')}건
          {fees.promotionDiscountUnknown.count > 0
            ? ` (원금 ${formatWon(fees.promotionDiscountUnknown.grossAmount)})`
            : ''}
        </li>
        {fees.unclassified.count > 0 ? (
          <li>
            정책을 알 수 없는 건 {fees.unclassified.count.toLocaleString('ko-KR')}건 · 수수료{' '}
            {formatWon(fees.unclassified.fee)}
          </li>
        ) : null}
        {Number(fees.voided.value) > 0 ? (
          <li>무효 처리된 수수료 {formatWon(fees.voided.value)} (발생 수수료와 따로 셌어요)</li>
        ) : null}
      </ul>
    </div>
  )
}
