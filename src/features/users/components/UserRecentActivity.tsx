import { Button, EmptyState, SampleBadge } from '@/design-system'
import { formatDateTime } from '@/shared/lib/utils'
import type { UserRecentActivity } from '@/shared/types/user'

type Props = {
  activities: UserRecentActivity[]
  provisional?: boolean
  onViewAll: () => void
}

export function UserRecentActivity({
  activities,
  provisional,
  onViewAll,
}: Props) {
  if (!activities.length) {
    return (
      <EmptyState
        title="최근 활동 없음"
        description="표시할 활동 이력이 없습니다."
      />
    )
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-section font-semibold text-text">최근 활동</h2>
          {provisional ? <SampleBadge /> : null}
        </div>
        <Button variant="ghost" size="sm" onClick={onViewAll}>
          전체 이력 보기
        </Button>
      </div>
      <ul className="divide-y divide-border border-t border-border">
        {activities.map((item) => (
          <li
            key={`${item.at}-${item.type}-${item.label}`}
            className="flex items-start justify-between gap-3 py-3"
          >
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
          </li>
        ))}
      </ul>
    </div>
  )
}
