import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Props = {
  /** 왼쪽: 보조 정보(예: "다음 건 자동으로 열려요") 또는 보조 버튼 */
  leading?: ReactNode
  /** 오른쪽: 확정 버튼. 거절(dangerWeak/secondary) → 승인(primary) 순서 */
  children: ReactNode
  className?: string
}

/**
 * 업무 패널 하단 고정 행동 영역.
 * 한 업무의 확정 버튼은 여기 한 곳에만 둔다 (헤더·카드 중복 금지).
 */
export function ActionBar({ leading, children, className }: Props) {
  return (
    <div
      className={cn(
        'sticky bottom-0 z-[var(--z-sticky)] flex min-h-[var(--action-bar-h)] shrink-0 items-center justify-between gap-3 border-t border-border bg-surface px-6 py-3',
        className,
      )}
    >
      <div className="min-w-0 text-sm text-text-tertiary">{leading}</div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  )
}
