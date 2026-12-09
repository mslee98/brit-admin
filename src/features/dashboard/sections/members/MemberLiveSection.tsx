import { Badge, WidgetCard } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import { dashboardLabels, IN_PROGRESS_LABELS } from '@/features/dashboard/lib/dashboardCopy'
import { formatCoin } from '@/features/dashboard/lib/format'
import { useMemberLive } from '@/features/dashboard/lib/memberQueries'
import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** 지금 값 한 칸 — 같은 상태로 거르는 목록이 있을 때만 [보기] */
function LiveStat({
  label,
  value,
  sub,
  to,
  alert = false,
}: {
  label: string
  value: number
  sub?: ReactNode
  to?: string
  alert?: boolean
}) {
  const warn = alert && value > 0
  return (
    <div className="min-w-0 rounded-ds-sm bg-bg-subtle px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-label text-text-secondary">{label}</span>
        {to ? (
          <Link to={to} className="shrink-0 text-label font-medium text-brand hover:underline">
            {dashboardLabels.view}
          </Link>
        ) : null}
      </div>
      <div
        className={cn(
          'mt-0.5 text-section font-bold tabular-nums',
          warn ? 'text-danger' : 'text-text',
        )}
      >
        {value.toLocaleString('ko-KR')}
        {warn ? <span className="sr-only"> (확인 필요)</span> : null}
      </div>
      {sub ? <div className="truncate text-caption text-text-tertiary">{sub}</div> : null}
    </div>
  )
}

/** ② 지금 기준 — 기간과 관계없는 진행·대기·멈춤 */
export function MemberLiveSection() {
  const live = useMemberLive()
  return (
    <WidgetCard
      title="지금"
      description="기간과 관계없이 지금 진행·대기 중인 것"
      action={<Badge>{dashboardLabels.nowBasis}</Badge>}
    >
      <SectionState query={live} skeletonHeight={72}>
        {(data) => {
          const transferStuck = data.stuck.transferOver30m
          return (
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <LiveStat
                label="매칭 중"
                value={data.matching.count}
                sub={formatCoin(data.matching.coinAmount)}
              />
              <LiveStat label="판매자 응답 대기" value={data.sellerResponsePending.count} />
              <LiveStat
                label="판매 대기 주문"
                value={data.market.count}
                sub={`남은 ${formatCoin(data.market.remainingCoinAmount)}`}
              />
              <LiveStat
                label={IN_PROGRESS_LABELS.WAITING_BUYER_PAYMENT}
                value={data.tradesInProgress.WAITING_BUYER_PAYMENT}
                to="/trades?tab=WAITING_BUYER_PAYMENT"
              />
              <LiveStat
                label={IN_PROGRESS_LABELS.WAITING_SELLER_CONFIRMATION}
                value={data.tradesInProgress.WAITING_SELLER_CONFIRMATION}
                to="/trades?tab=WAITING_SELLER_CONFIRMATION"
              />
              <LiveStat
                label="입금 기한 초과"
                value={data.stuck.paymentTimeout}
                to="/trades?tab=TIMEOUT"
                alert
              />
              <LiveStat
                label="분쟁 중"
                value={data.stuck.disputed}
                sub={`미배정 ${data.stuck.disputesUnassigned.toLocaleString('ko-KR')}`}
                to="/trades?tab=DISPUTED"
                alert
              />
              <LiveStat
                label="Coin 이전 30분+"
                value={transferStuck.count}
                sub={`${IN_PROGRESS_LABELS.COIN_TRANSFERRING} ${data.tradesInProgress.COIN_TRANSFERRING.toLocaleString('ko-KR')}`}
                to={transferStuck.tradeIds[0] ? `/trades/${transferStuck.tradeIds[0]}` : undefined}
                alert
              />
            </div>
          )
        }}
      </SectionState>
    </WidgetCard>
  )
}
