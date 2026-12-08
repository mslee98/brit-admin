import { formatApiError } from '@/shared/api/types'
import { AlertCircle } from 'lucide-react'
import { EmptyState } from './EmptyState'

/**
 * 목록 조회 실패 — "없어요"와 구분한다. 장애를 대기 건 없음으로 오인하지 않게
 * 오류 내용과 다시 시도를 함께 보여준다.
 */
export function ListError({
  error,
  onRetry,
  title = '목록을 불러오지 못했어요',
}: {
  error: unknown
  onRetry: () => void
  title?: string
}) {
  return (
    <div className="rounded-[var(--radius-md)] border border-border">
      <EmptyState
        title={title}
        description={formatApiError(error)}
        icon={<AlertCircle size={28} strokeWidth={1.5} className="text-danger" />}
        actionLabel="다시 시도"
        onAction={onRetry}
      />
    </div>
  )
}
