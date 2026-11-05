import { EmptyState, WidgetCard } from '@/design-system'
import type { Partner } from '@/shared/types/partner'
import { StickyNote } from 'lucide-react'

type Props = {
  partner: Partner
  onEdit: () => void
}

export function PartnerMemoWidget({ partner, onEdit }: Props) {
  const memo = partner.memo?.trim()

  return (
    <WidgetCard
      title="메모"
      fill
      action={
        <button
          type="button"
          onClick={onEdit}
          className="text-sm font-medium text-brand hover:underline"
        >
          {memo ? '수정' : '+ 메모 작성'}
        </button>
      }
    >
      {memo ? (
        <p className="whitespace-pre-wrap text-sm text-text-body">{memo}</p>
      ) : (
        <EmptyState
          icon={<StickyNote size={28} strokeWidth={1.5} />}
          title="메모 없음"
          description="계약·운영 메모를 남겨 두면 인수인계에 도움이 돼요."
          actionLabel="메모 작성"
          onAction={onEdit}
        />
      )}
    </WidgetCard>
  )
}
