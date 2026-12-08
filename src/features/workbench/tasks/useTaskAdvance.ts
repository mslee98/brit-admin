import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { useQueryClient } from '@tanstack/react-query'

/**
 * 판정형 업무 1건을 끝낸 뒤 대기열을 새로 고치고 다음 건을 연다.
 * 같은 유형을 먼저 고르고, 없으면 목록의 다음 건, 그것도 없으면 선택을 푼다.
 */
export function useTaskAdvance({
  current,
  queueItems,
  onSelectNext,
  onClearSelection,
}: {
  current: WorkQueueItem
  queueItems: WorkQueueItem[]
  onSelectNext: (item: WorkQueueItem) => void
  onClearSelection: () => void
}) {
  const queryClient = useQueryClient()

  return async function advance() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['work-queue'] }),
      queryClient.invalidateQueries({ queryKey: ['ops-summary'] }),
    ])
    const rest = queueItems.filter((row) => row.key !== current.key)
    const next = rest.find((row) => row.type === current.type) ?? rest[0]
    if (next) onSelectNext(next)
    else onClearSelection()
  }
}
