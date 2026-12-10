import { EmptyState } from '@/design-system'
import {
  settlementAnyStatusLabel,
  settlementEventActionLabel,
} from '@/features/partners/lib/settlementCopy'
import { formatDateTime } from '@/shared/lib/utils'
import type { PartnerSettlementEvent } from '@/shared/types/partnerSettlement'

/** 정산 이력 — 최신이 위 */
export function SettlementEventList({
  events,
}: {
  events: PartnerSettlementEvent[]
}) {
  if (events.length === 0) {
    return <EmptyState title="이력이 없어요" />
  }
  const sorted = [...events].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
  return (
    <ol className="space-y-3">
      {sorted.map((event) => (
        <li key={event.id} className="border-l-2 border-border pl-3">
          <p className="text-sm font-medium text-text">
            {settlementEventActionLabel(event.action)}
            {event.fromStatus || event.toStatus ? (
              <span className="ml-2 font-normal text-text-secondary">
                {settlementAnyStatusLabel(event.fromStatus)} →{' '}
                {settlementAnyStatusLabel(event.toStatus)}
              </span>
            ) : null}
          </p>
          <p className="text-xs text-text-secondary">
            {formatDateTime(event.createdAt)} ·{' '}
            {event.actorUserId ? '관리자' : '자동(스케줄러)'}
          </p>
          {event.reason ? (
            <p className="mt-1 text-sm text-text-body">사유: {event.reason}</p>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
