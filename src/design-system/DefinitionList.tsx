import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

export type DefinitionItem = {
  label: string
  value: ReactNode
}

type Props = {
  items: DefinitionItem[]
  columns?: 1 | 2
  /** Horizontal label+value pairs; denser for drawers */
  dense?: boolean
  className?: string
}

export function DefinitionList({
  items,
  columns = 1,
  dense = false,
  className,
}: Props) {
  if (dense) {
    return (
      <dl
        className={cn(
          'grid gap-x-4 gap-y-1.5',
          columns === 2 ? 'grid-cols-2' : 'grid-cols-1',
          className,
        )}
      >
        {items.map((item) => (
          <div
            key={item.label}
            className={cn(
              'grid items-baseline gap-x-3 text-sm',
              // 한 줄 목록(사이드 패널 등)은 라벨 칸을 넓혀 '남은 환전 가능액' 같은 라벨도 한 줄에 둔다
              columns === 2
                ? 'grid-cols-[5.5rem_minmax(0,1fr)]'
                : 'grid-cols-[7.5rem_minmax(0,1fr)]',
            )}
          >
            <dt className="break-keep text-text-tertiary">{item.label}</dt>
            {/* 계좌·전화번호가 중간에서 끊겨 들여쓰기처럼 넘어가지 않게: 단어 단위로 줄바꿈하고,
                칸보다 긴 한 덩어리일 때만 끊는다 */}
            <dd className="min-w-0 break-keep tabular-nums text-text-body [overflow-wrap:anywhere]">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <dl
      className={cn(
        'gap-3',
        columns === 2 ? 'grid sm:grid-cols-2' : 'flex flex-col',
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-text-tertiary">{item.label}</dt>
          <dd className="mt-0.5 text-sm text-text-body">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
