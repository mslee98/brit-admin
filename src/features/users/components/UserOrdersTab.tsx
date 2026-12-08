import {
  Badge,
  DataNotice,
  DataTable,
  EmptyState,
  MetricWidget,
  SampleBadge,
  WidgetCard,
} from '@/design-system'
import {
  formatCompletionRate,
  formatOpsCount,
} from '@/features/users/lib/opsFormat'
import {
  tradeStatusLabel,
  tradeStatusTone,
} from '@/features/p2p/lib/p2pCopy'
import { tradesApi } from '@/shared/api/trades'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { UserOpsSnapshot } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeftRight, ChartColumn, CircleX, Timer } from 'lucide-react'
import { Link } from 'react-router-dom'

type Props = {
  userId: string
  opsSnapshot?: UserOpsSnapshot
}

/**
 * 주문·거래 — 운영자가 보는 핵심: 지금 막힌 건 / 누적 신뢰도 / 당사자 역할.
 */
export function UserOrdersTab({ userId, opsSnapshot }: Props) {
  const provisional = Boolean(opsSnapshot?.provisional)
  const tradesQuery = useQuery({
    queryKey: ['user', userId, 'trades'],
    queryFn: () =>
      tradesApi.search({ partyUserId: userId, page: 1, size: 20 }),
  })

  const lifetime = opsSnapshot?.lifetimeTrades
  const completed = opsSnapshot?.completedTrades
  const ongoing = opsSnapshot?.ongoingTrades
  const cancelled = opsSnapshot?.cancelledTrades
  const completion = formatCompletionRate(completed, lifetime)

  return (
    <div className="space-y-4">
      {provisional ? (
        <DataNotice>
          상단 집계는 <SampleBadge className="align-middle">샘플</SampleBadge>{' '}
          일 수 있어요. 아래 목록은 거래 API 기준이에요.
        </DataNotice>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricWidget
          label="진행 중"
          value={formatOpsCount(ongoing, '건')}
          hint={
            opsSnapshot?.ongoingTradeAmount != null
              ? `${formatCoinAmount(opsSnapshot.ongoingTradeAmount)}원`
              : undefined
          }
          icon={<Timer size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="누적 거래"
          value={formatOpsCount(lifetime, '건')}
          hint={completion === '—' ? undefined : completion}
          icon={<ChartColumn size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="완료"
          value={formatOpsCount(completed, '건')}
          icon={<ArrowLeftRight size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="취소"
          value={formatOpsCount(cancelled, '건')}
          icon={<CircleX size={18} strokeWidth={1.75} />}
        />
      </div>

      <WidgetCard
        title="최근 거래"
        description="이 사용자가 구매·판매 당사자인 거래예요. 행을 누르면 거래 상세로 이동해요."
        action={
          <Link
            to="/trades"
            className="text-sm font-medium text-brand hover:underline"
          >
            전체 거래
          </Link>
        }
      >
        {tradesQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : tradesQuery.isError ? (
          <EmptyState
            title="거래를 불러오지 못했어요"
            description={formatApiError(tradesQuery.error)}
          />
        ) : (
          <DataTable
            framed={false}
            rows={tradesQuery.data?.items ?? []}
            rowKey={(r) => r.id}
            empty={
              <EmptyState
                title="거래 내역이 없어요"
                description="매칭·체결되면 여기에 최근 거래가 쌓여요."
              />
            }
            columns={[
              {
                key: 'number',
                header: '거래번호',
                render: (r) => (
                  <Link
                    to={`/trades/${r.id}`}
                    className="font-medium text-brand hover:underline"
                  >
                    {r.tradeNumber}
                  </Link>
                ),
              },
              {
                key: 'role',
                header: '역할',
                render: (r) => {
                  const isBuyer = r.buyer.userId === userId
                  return (
                    <Badge tone={isBuyer ? 'brand' : 'neutral'}>
                      {isBuyer ? '구매' : '판매'}
                    </Badge>
                  )
                },
              },
              {
                key: 'counterparty',
                header: '상대방',
                render: (r) => {
                  const other =
                    r.buyer.userId === userId ? r.seller : r.buyer
                  return (
                    <span className="text-sm text-text-body">
                      {other.name}
                      <span className="mt-0.5 block text-caption text-text-tertiary">
                        {other.loginId}
                      </span>
                    </span>
                  )
                },
              },
              {
                key: 'amount',
                header: '금액',
                align: 'right',
                className: 'tabular-nums',
                render: (r) => (
                  <span>
                    {formatCoinAmount(r.coinAmount)} Coin
                    <span className="mt-0.5 block text-caption text-text-tertiary">
                      {formatCoinAmount(r.paymentAmount)}원
                    </span>
                  </span>
                ),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) => (
                  <Badge tone={tradeStatusTone(r.status)}>
                    {tradeStatusLabel(r.status)}
                  </Badge>
                ),
              },
              {
                key: 'at',
                header: '생성',
                render: (r) => formatDateTime(r.createdAt),
              },
            ]}
          />
        )}
      </WidgetCard>
    </div>
  )
}
