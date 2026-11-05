import {
  Badge,
  DefinitionList,
  EmptyState,
  RelativeTime,
  Tabs,
  UserStatusBadge,
} from '@/design-system'
import {
  EvidenceLightbox,
  EvidencePane,
} from '@/features/inbox/DisputeEvidence'
import { InspectorExternalLink } from '@/features/inbox/InspectorExternalLink'
import {
  disputeStatusLabel,
  disputeStatusTone,
} from '@/features/inbox/disputeCopy'
import {
  evidenceMessages,
  evidenceSrc,
  type EvidenceMessage,
} from '@/features/inbox/evidence'
import {
  isContextTabId,
  type ContextTabId,
  type InspectorPartyRole,
} from '@/features/inbox/inspectorView'
import { tradeEventLabel, tradeStatusLabel } from '@/features/p2p/lib/p2pCopy'
import { disputesApi } from '@/shared/api/disputes'
import { usersApi } from '@/shared/api/users'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { AdminParty } from '@/shared/types/p2p'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'

type Props = {
  disputeId: string
  tab: ContextTabId
  onTabChange: (tab: ContextTabId) => void
  onInspectParty: (userId: string, role: InspectorPartyRole) => void
  onInspectTrade: () => void
}

export function DisputeContextPanel({
  disputeId,
  tab,
  onTabChange,
  onInspectParty,
  onInspectTrade,
}: Props) {
  const { data: dispute, isLoading, isError } = useQuery({
    queryKey: ['dispute', disputeId],
    queryFn: () => disputesApi.getDetail(disputeId),
  })
  const [preview, setPreview] = useState<EvidenceMessage | null>(null)
  const { data: messagesData } = useQuery({
    queryKey: ['dispute-messages', disputeId],
    queryFn: () => disputesApi.listMessages(disputeId, { page: 1, size: 100 }),
  })
  const evidenceCount = evidenceMessages(messagesData?.items ?? []).length

  if (isLoading) {
    return <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
  }

  if (isError || !dispute) {
    return (
      <EmptyState
        title="분쟁을 찾을 수 없어요"
        description="목록에서 다른 건을 선택해 주세요."
      />
    )
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <Tabs
        items={[
          { id: 'trade', label: '거래' },
          { id: 'parties', label: '사용자' },
          {
            id: 'evidence',
            label: '증빙',
            count: evidenceCount,
          },
          {
            id: 'events',
            label: '이벤트',
            count: dispute.trade.events.length,
          },
        ]}
        value={tab}
        onChange={(id) => {
          if (isContextTabId(id)) onTabChange(id)
        }}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'trade' ? (
          <div className="space-y-4 p-4">
            <DefinitionList
              columns={1}
              items={[
                {
                  label: '분쟁 번호',
                  value: dispute.disputeNumber,
                },
                {
                  label: '거래 상태',
                  value: (
                    <span className="inline-flex items-center gap-2">
                      {tradeStatusLabel(dispute.trade.status)}
                      <Badge tone={disputeStatusTone(dispute.status)}>
                        {disputeStatusLabel(dispute.status)}
                      </Badge>
                    </span>
                  ),
                },
                {
                  label: '금액',
                  value: (
                    <button
                      type="button"
                      onClick={onInspectTrade}
                      className="rounded-ds-sm text-left hover:bg-bg"
                    >
                      {formatCoinAmount(dispute.paymentAmount)}원
                    </button>
                  ),
                },
                {
                  label: '입금 선언',
                  value: formatDateTime(dispute.trade.buyerReportedPaidAt),
                },
                {
                  label: '은행',
                  value: dispute.trade.sellerBankAccount.bankName,
                },
                {
                  label: '계좌',
                  value: dispute.trade.sellerBankAccount.accountNumber,
                },
                {
                  label: '예금주',
                  value: dispute.trade.sellerBankAccount.holderName,
                },
              ]}
            />
            <InspectorExternalLink href={`/trades/${dispute.tradeId}`}>
              새 탭에서 거래 전체보기
            </InspectorExternalLink>
          </div>
        ) : null}

        {tab === 'parties' ? (
          <div>
            <PartyCard
              role="buyer"
              party={dispute.buyer}
              onInspect={() =>
                dispute.buyer.userId &&
                onInspectParty(dispute.buyer.userId, 'buyer')
              }
            />
            <PartyCard
              role="seller"
              party={dispute.seller}
              onInspect={() =>
                dispute.seller.userId &&
                onInspectParty(dispute.seller.userId, 'seller')
              }
            />
          </div>
        ) : null}

        {tab === 'evidence' ? (
          <EvidencePane disputeId={disputeId} onPreview={setPreview} />
        ) : null}

        {tab === 'events' ? (
          dispute.trade.events.length === 0 ? (
            <EmptyState title="이벤트가 없어요" />
          ) : (
            <ul className="divide-y divide-border">
              {dispute.trade.events.map((event) => (
                <li
                  key={`${event.eventCode}-${event.createdAt}`}
                  className="px-4 py-3"
                >
                  <p className="text-sm font-medium text-text">
                    {tradeEventLabel(event.eventCode)}
                  </p>
                  <p className="mt-0.5 text-sm text-text-tertiary">
                    {event.actorType} · {formatDateTime(event.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </div>
      {preview ? (
        <EvidenceLightbox
          src={evidenceSrc(preview.imageUrl)}
          alt={preview.body || '증빙'}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  )
}

function PartyCard({
  role,
  party,
  onInspect,
}: {
  role: InspectorPartyRole
  party: AdminParty
  onInspect: () => void
}) {
  const roleLabel = role === 'buyer' ? '구매자' : '판매자'
  const { data: user } = useQuery({
    queryKey: ['user', party.userId],
    queryFn: () => usersApi.getDetail(party.userId),
    enabled: Boolean(party.userId),
    retry: false,
  })
  const { data: snapshot } = useQuery({
    queryKey: ['user-ops-snapshot', party.userId],
    queryFn: () => usersApi.getOpsSnapshot(party.userId),
    enabled: Boolean(party.userId),
    retry: false,
  })

  if (!party.userId) {
    return (
      <div className="border-b border-border px-4 py-4">
        <EmptyState title={`${roleLabel} 정보가 없어요`} />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onInspect}
      className="flex w-full items-start justify-between gap-3 border-b border-border px-4 py-4 text-left hover:bg-bg"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-base font-semibold text-text">
            {party.name || user?.name || '—'}
          </h3>
          {user ? <UserStatusBadge status={user.status} /> : null}
        </div>
        <p className="mt-0.5 text-sm text-text-tertiary">{roleLabel}</p>
        {snapshot ? (
          <p className="mt-2 text-sm text-text-secondary">
            완료 거래 {snapshot.completedTrades.toLocaleString('ko-KR')}건 · 분쟁{' '}
            {snapshot.lifetimeDisputes.toLocaleString('ko-KR')}건
          </p>
        ) : null}
        <p className="mt-0.5 text-sm text-text-tertiary">
          최근 활동{' '}
          {user?.lastLoginAt ? (
            <RelativeTime iso={user.lastLoginAt} />
          ) : (
            '—'
          )}
        </p>
      </div>
      <ChevronRight
        size={18}
        strokeWidth={1.75}
        className="mt-1 shrink-0 text-text-tertiary"
      />
    </button>
  )
}
