import { EmptyState, WidgetCard } from '@/design-system'
import { StickyNote } from 'lucide-react'

/** 운영 메모 — API 연동 전 UI 골격 */
export function UserMemoWidget() {
  return (
    <WidgetCard
      title="메모"
      fill
      action={
        <span className="text-sm text-text-tertiary" title="연동 예정">
          + 메모 작성
        </span>
      }
    >
      <EmptyState
        icon={<StickyNote size={28} strokeWidth={1.5} />}
        title="메모 없음"
        description="운영 메모 API 연동 후 작성할 수 있습니다."
      />
    </WidgetCard>
  )
}
