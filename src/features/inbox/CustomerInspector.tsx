import { EmptyState, RelativeTime, UserStatusBadge } from '@/design-system'
import { InspectorExternalLink } from '@/features/inbox/InspectorExternalLink'
import {
  disputeReasonLabel,
  disputeResolutionLabel,
} from '@/features/inbox/disputeCopy'
import { formatMonthDay } from '@/features/inbox/inspectorFormat'
import {
  INSPECTOR_TIMELINE_PAGE_SIZE,
  type InspectorPartyRole,
} from '@/features/inbox/inspectorView'
import { tradeStatusLabel } from '@/features/p2p/lib/p2pCopy'
import { disputesApi } from '@/shared/api/disputes'
import { tradesApi } from '@/shared/api/trades'
import { usersApi } from '@/shared/api/users'
import { formatCoinAmount, formatPhone } from '@/shared/lib/utils'
import type { AdminParty } from '@/shared/types/p2p'
import { useQuery } from '@tanstack/react-query'

type Props = {
  userId: string
  role: InspectorPartyRole
  fallbackParty?: AdminParty
  currentTradeId?: string
}

export function CustomerInspector({
  userId,
  role,
  fallbackParty,
  currentTradeId,
}: Props) {
  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => usersApi.getDetail(userId),
    retry: false,
  })
  const { data: snapshot } = useQuery({
    queryKey: ['user-ops-snapshot', userId],
    queryFn: () => usersApi.getOpsSnapshot(userId),
    retry: false,
  })
  const { data: recentTrades } = useQuery({
    queryKey: ['user-recent-trades', userId],
    queryFn: () =>
      tradesApi.search({
        partyUserId: userId,
        page: 1,
        size: INSPECTOR_TIMELINE_PAGE_SIZE,
      }),
    retry: false,
  })
  const { data: pastDisputes } = useQuery({
    queryKey: ['user-past-disputes', userId],
    // 판결로 닫힌 건만. CANCELLED 분쟁 상태(미판결 취소)는 이력에 넣지 않는다.
    queryFn: () =>
      disputesApi.search({
        partyUserId: userId,
        status: 'RESOLVED',
        page: 1,
        size: INSPECTOR_TIMELINE_PAGE_SIZE,
      }),
    retry: false,
  })

  if (isLoading) {
    return <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
  }

  const name = user?.name || fallbackParty?.name || '—'
  const loginId = user?.loginId || fallbackParty?.loginId
  const roleLabel = role === 'buyer' ? '구매자' : '판매자'

  if (!user && !fallbackParty?.name) {
    return (
      <EmptyState
        title="사용자 정보를 찾을 수 없어요"
        description="사용자 관리 페이지에서 다시 확인해 주세요."
      />
    )
  }

  const pastItems = (pastDisputes?.items ?? []).filter(
    (row) => row.tradeId !== currentTradeId,
  )

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-4 py-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-text">
              {name}
            </h3>
            <p className="mt-0.5 text-sm text-text-tertiary">
              {roleLabel}
              {loginId ? ` · ${loginId}` : ''}
            </p>
          </div>
          {user ? <UserStatusBadge status={user.status} /> : null}
        </div>
        <dl className="mt-3 space-y-2 text-sm">
          {user ? (
            <div>
              <dt className="text-text-tertiary">전화번호</dt>
              <dd className="mt-0.5 text-text">{formatPhone(user.phoneE164)}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-text-tertiary">최근 로그인</dt>
            <dd className="mt-0.5 text-text">
              {user?.lastLoginAt ? (
                <RelativeTime iso={user.lastLoginAt} />
              ) : (
                '—'
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">운영 Snapshot</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
          <Metric
            label="완료 거래"
            value={snapshot?.completedTrades}
          />
          <Metric label="진행 거래" value={snapshot?.ongoingTrades} />
          <Metric
            label="취소 거래"
            value={snapshot?.cancelledTrades}
          />
          <Metric label="분쟁" value={snapshot?.lifetimeDisputes} />
          <Metric
            label="강제 처리"
            value={snapshot?.forceCompletedDisputes}
          />
        </dl>
      </div>

      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">최근 거래</p>
        {recentTrades && recentTrades.items.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {recentTrades.items.map((row) => {
              const current = row.id === currentTradeId
              return (
                <li key={row.id} className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="shrink-0 tabular-nums text-text-tertiary">
                    {formatMonthDay(row.createdAt)}
                  </span>
                  <span className="min-w-0 flex-1 truncate tabular-nums text-text">
                    {formatCoinAmount(row.paymentAmount)}원
                  </span>
                  <span className="shrink-0 text-text-secondary">
                    {current ? '현재 분쟁' : tradeStatusLabel(row.status)}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-text-tertiary">최근 거래가 없어요.</p>
        )}
      </div>

      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-medium text-text">과거 분쟁</p>
        {pastItems.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {pastItems.map((row) => (
              <li key={row.id} className="text-sm">
                <p>
                  <span className="tabular-nums text-text-tertiary">
                    {formatMonthDay(row.requestedAt)}
                  </span>{' '}
                  <span className="text-text">
                    {disputeReasonLabel(row.reasonCode)}
                  </span>
                </p>
                <p className="mt-0.5 text-text-secondary">
                  → {disputeResolutionLabel(row.resolution)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-text-tertiary">과거 분쟁이 없어요.</p>
        )}
      </div>

      <div className="px-4 py-4">
        <InspectorExternalLink href={`/users/${userId}`}>
          전체 사용자 보기
        </InspectorExternalLink>
      </div>
    </div>
  )
}

function Metric({
  label,
  value,
}: {
  label: string
  value: number | undefined
}) {
  return (
    <div>
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="mt-0.5 font-medium tabular-nums text-text">
        {typeof value === 'number' ? value.toLocaleString('ko-KR') : '—'}
      </dd>
    </div>
  )
}
