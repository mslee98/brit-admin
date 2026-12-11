import { EmptyState } from '@/design-system'
import { CustomerInspector } from '@/features/inbox/CustomerInspector'
import {
  supportEscalatedLabel,
  supportOpsStatusLabel,
  supportSourceLabel,
  supportStatusLabel,
  supportTopicLabel,
} from '@/features/inbox/inquiryCopy'
import { tradeStatusLabel } from '@/features/p2p/lib/p2pCopy'
import { tradesApi } from '@/shared/api/trades'
import type { AdminSupportConversation } from '@/shared/types/support'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

type Props = {
  conversation: AdminSupportConversation
}

/** Inquiry Inspector: 가이드 메타 · User · (선택) Trade */
export function InquiryInspector({ conversation }: Props) {
  const tradeId = conversation.tradeId

  const { data: trade } = useQuery({
    queryKey: ['trade', tradeId],
    queryFn: () => tradesApi.getDetail(tradeId!),
    enabled: Boolean(tradeId),
    retry: false,
  })

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      <section className="space-y-2 border-b border-border px-4 py-4">
        <h3 className="text-sm font-semibold text-text">상담 맥락</h3>
        <dl className="space-y-1.5 text-sm">
          <Row label="주제" value={supportTopicLabel(conversation.topic)} />
          <Row label="리프" value={conversation.leafId ?? '—'} />
          <Row label="유입" value={supportSourceLabel(conversation.source)} />
          <Row
            label="상태"
            value={supportStatusLabel(conversation.status)}
          />
          <Row
            label="운영"
            value={supportOpsStatusLabel(conversation.opsStatus)}
          />
          {conversation.escalatedTo ? (
            <Row
              label="이관"
              value={`${supportEscalatedLabel(conversation.escalatedTo)}${
                conversation.escalatedDisputeId
                  ? ` · ${conversation.escalatedDisputeId.slice(0, 8)}…`
                  : ''
              }`}
            />
          ) : null}
        </dl>
        {conversation.escalatedDisputeId ? (
          <Link
            to={`/workbench?type=dispute&id=${conversation.escalatedDisputeId}`}
            className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
          >
            연결된 분쟁 열기
          </Link>
        ) : null}
      </section>

      {tradeId ? (
        <section className="space-y-2 border-b border-border px-4 py-4">
          <h3 className="text-sm font-semibold text-text">관련 거래</h3>
          {trade ? (
            <dl className="space-y-1.5 text-sm">
              <Row label="번호" value={trade.tradeNumber} />
              <Row label="상태" value={tradeStatusLabel(trade.status)} />
              <Link
                to={`/trades/${trade.id}`}
                className="inline-block text-sm font-medium text-brand hover:underline"
              >
                거래 상세
              </Link>
            </dl>
          ) : (
            <p className="text-sm text-text-secondary">
              거래 {tradeId.slice(0, 8)}… 요약 로딩 중 또는 없음
            </p>
          )}
        </section>
      ) : null}

      <section className="min-h-0 flex-1">
        <div className="border-b border-border px-4 py-2">
          <h3 className="text-sm font-semibold text-text">고객</h3>
        </div>
        {conversation.userId ? (
          <CustomerInspector
            userId={conversation.userId}
            role="buyer"
            currentTradeId={tradeId ?? undefined}
          />
        ) : (
          <EmptyState title="고객 정보가 없어요" description="" />
        )}
      </section>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-14 shrink-0 text-text-tertiary">{label}</dt>
      <dd className="min-w-0 break-all text-text">{value}</dd>
    </div>
  )
}
