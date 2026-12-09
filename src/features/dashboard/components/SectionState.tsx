import { ListError } from '@/design-system'
import { dashboardLabels } from '@/features/dashboard/lib/dashboardCopy'
import { cn } from '@/shared/lib/utils'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'

/** 처음 불러오는 동안의 자리 — 영역 높이를 비슷하게 잡아 화면이 뛰지 않게 */
export function SectionSkeleton({ height = 160 }: { height?: number }) {
  return (
    <div
      role="status"
      aria-label="불러오는 중이에요"
      className="animate-pulse rounded-ds-sm bg-bg"
      style={{ height }}
    />
  )
}

/**
 * 대시보드 영역 한 칸의 로딩·오류·갱신 상태.
 * - 처음: 스켈레톤 · 실패(값 없음): 오류 + 다시 시도
 * - 기간을 바꾸는 동안(이전 값 표시)·다시 받는 중 실패: 이전 값을 흐리게 둔다
 */
export function SectionState<T>({
  query,
  skeletonHeight,
  children,
}: {
  query: UseQueryResult<T>
  skeletonHeight?: number
  children: (data: T) => ReactNode
}) {
  if (query.data === undefined) {
    if (query.isError) {
      return (
        <ListError
          error={query.error}
          onRetry={() => void query.refetch()}
          title={dashboardLabels.sectionError}
        />
      )
    }
    return <SectionSkeleton height={skeletonHeight} />
  }
  return (
    <div
      className={cn(
        'transition-opacity duration-[var(--duration-fast)]',
        query.isPlaceholderData && 'opacity-60',
      )}
      aria-busy={query.isPlaceholderData}
    >
      {children(query.data)}
    </div>
  )
}
