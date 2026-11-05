import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type ColSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12

const spanClass: Record<ColSpan, string> = {
  1: 'lg:col-span-1',
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  10: 'lg:col-span-10',
  11: 'lg:col-span-11',
  12: 'lg:col-span-12',
}

type BentoGridProps = {
  children: ReactNode
  className?: string
}

/**
 * 12열 벤토 그리드. 셀은 `BentoCell`의 `span`으로 너비를 지정한다.
 * 모바일은 1열, lg 이상에서 12열.
 */
export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-4',
        className,
      )}
    >
      {children}
    </div>
  )
}

type BentoCellProps = {
  children: ReactNode
  /** lg 이상 열 수 (기본 4 = 1/3) */
  span?: ColSpan
  className?: string
}

export function BentoCell({
  children,
  span = 4,
  className,
}: BentoCellProps) {
  return (
    <div className={cn('col-span-1 min-w-0', spanClass[span], className)}>
      {children}
    </div>
  )
}
