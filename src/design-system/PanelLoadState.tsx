import { formatApiError } from '@/shared/api/types'
import { Button } from './Button'

/**
 * 사이드 패널 본문을 아직 그릴 수 없을 때 — 불러오는 중 / 불러오기 실패(+다시 시도).
 * 모든 패널이 같은 모양으로 보이게 한다.
 */
export function PanelLoadState({
  error,
  errorTitle,
  onRetry,
}: {
  /** 실패했으면 오류, 아직 불러오는 중이면 null */
  error: unknown
  errorTitle: string
  onRetry?: () => void
}) {
  if (!error) {
    return <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
  }
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-danger">{errorTitle}</p>
      <p className="text-sm text-text-secondary">{formatApiError(error)}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          다시 시도
        </Button>
      ) : null}
    </div>
  )
}
