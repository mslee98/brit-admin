import { EmptyState, SampleBadge, WidgetCard } from '@/design-system'
import { formatDateTime } from '@/shared/lib/utils'
import type { UserRecentActivity } from '@/shared/types/user'

type Props = {
  activities: UserRecentActivity[]
  provisional?: boolean
  onViewAll: () => void
}

export function UserActivityWidget({
  activities,
  provisional,
  onViewAll,
}: Props) {
  return (
    <WidgetCard
      title="최근 주요 활동"
      action={
        <div className="flex items-center gap-2">
          {provisional ? <SampleBadge /> : null}
          <button
            type="button"
            onClick={onViewAll}
            className="text-sm font-medium text-brand hover:underline"
          >
            전체 이력
          </button>
        </div>
      }
    >
      {!activities.length ? (
        <EmptyState
          title="최근 활동 없음"
          description="표시할 활동 이력이 없습니다."
        />
      ) : (
        <ol className="relative space-y-0 border-l border-border pl-4">
          {activities.map((item) => (
            <li
              key={`${item.at}-${item.type}-${item.label}`}
              className="relative pb-4 last:pb-0"
            >
              <span
                className="absolute -left-[1.3125rem] top-1.5 size-2.5 rounded-full border-2 border-brand bg-surface"
                aria-hidden
              />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-text">{item.label}</p>
                  <p className="mt-0.5 text-caption text-text-tertiary">
                    {formatDateTime(item.at)}
                  </p>
                </div>
                {item.amount != null ? (
                  <span className="shrink-0 text-sm font-medium tabular-nums text-text-secondary">
                    {item.amount > 0 ? '+' : ''}
                    {item.amount.toLocaleString('ko-KR')}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  )
}
