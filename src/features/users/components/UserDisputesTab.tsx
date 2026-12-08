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
  disputePriorityLabel,
  disputeReasonLabel,
  disputeStatusLabel,
  disputeStatusTone,
} from '@/features/inbox/disputeCopy'
import { formatOpsCount } from '@/features/users/lib/opsFormat'
import { disputesApi } from '@/shared/api/disputes'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { UserOpsSnapshot } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { Gavel, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

type Props = {
  userId: string
  opsSnapshot?: UserOpsSnapshot
}

/**
 * 분쟁 — 진행·이력·역할. 상담 인박스로 바로 이어지게.
 */
export function UserDisputesTab({ userId, opsSnapshot }: Props) {
  const provisional = Boolean(opsSnapshot?.provisional)
  const disputesQuery = useQuery({
    queryKey: ['user', userId, 'disputes'],
    queryFn: () =>
      disputesApi.search({ partyUserId: userId, page: 1, size: 20 }),
  })

  return (
    <div className="space-y-4">
      {provisional ? (
        <DataNotice>
          상단 집계는 <SampleBadge className="align-middle">샘플</SampleBadge>{' '}
          일 수 있어요. 아래 목록은 분쟁 API 기준이에요.
        </DataNotice>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <MetricWidget
          label="진행 중"
          value={formatOpsCount(opsSnapshot?.ongoingDisputes, '건')}
          icon={<ShieldAlert size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="누적 분쟁"
          value={formatOpsCount(opsSnapshot?.lifetimeDisputes, '건')}
          icon={<Gavel size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="강제 완료"
          value={formatOpsCount(opsSnapshot?.forceCompletedDisputes, '건')}
          hint="운영 개입 이력"
          icon={<ShieldCheck size={18} strokeWidth={1.75} />}
        />
      </div>

      <WidgetCard
        title="분쟁 목록"
        description="이 사용자가 구매·판매 당사자인 분쟁이에요. 상담·증빙은 워크벤치에서 이어가요."
        action={
          <Link
            to="/workbench?type=dispute"
            className="text-sm font-medium text-brand hover:underline"
          >
            워크벤치
          </Link>
        }
      >
        {disputesQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : disputesQuery.isError ? (
          <EmptyState
            title="분쟁을 불러오지 못했어요"
            description={formatApiError(disputesQuery.error)}
          />
        ) : (
          <DataTable
            framed={false}
            rows={disputesQuery.data?.items ?? []}
            rowKey={(r) => r.id}
            empty={
              <EmptyState
                title="분쟁 내역이 없어요"
                description="분쟁이 열리면 상태·사유·상대방이 여기에 보여요."
              />
            }
            columns={[
              {
                key: 'number',
                header: '분쟁번호',
                render: (r) => (
                  <Link
                    to={`/workbench?type=dispute&id=${r.id}`}
                    className="font-medium text-brand hover:underline"
                  >
                    {r.disputeNumber}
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
                key: 'reason',
                header: '사유',
                render: (r) => disputeReasonLabel(r.reasonCode),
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
                key: 'priority',
                header: '우선',
                render: (r) => disputePriorityLabel(r.priority),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) => (
                  <Badge tone={disputeStatusTone(r.status)}>
                    {disputeStatusLabel(r.status)}
                  </Badge>
                ),
              },
              {
                key: 'at',
                header: '접수',
                render: (r) => formatDateTime(r.requestedAt),
              },
            ]}
          />
        )}
      </WidgetCard>
    </div>
  )
}
