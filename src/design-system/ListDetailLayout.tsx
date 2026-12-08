import { cn } from '@/shared/lib/utils'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import type { ReactNode } from 'react'

/** 이 폭 이상이면 목록과 패널을 나란히, 미만이면 패널을 목록 위에 띄운다 */
export const SIDE_PANEL_SPLIT_QUERY = '(min-width: 1440px)'

type Props = {
  /** 목록 영역 (페이지 여백 포함) */
  children: ReactNode
  /** 열린 패널 — 없으면 목록만 */
  panel?: ReactNode | null
  width?: 'md' | 'wide'
}

const widthVar = {
  md: 'w-[min(100%,var(--side-panel-w))]',
  wide: 'w-[min(100%,var(--side-panel-w-wide))]',
} as const

/**
 * 목록 + 사이드 패널 배치.
 * - 넓은 화면: 목록이 줄어들고 패널이 오른쪽에 붙는다 (목록·패널 각자 스크롤)
 * - 좁은 화면: 패널이 목록 위에 뜬다. 어둡게 덮지 않아 목록을 계속 쓸 수 있다
 */
export function ListDetailLayout({ children, panel, width = 'md' }: Props) {
  const split = useMediaQuery(SIDE_PANEL_SPLIT_QUERY)
  const open = panel != null && panel !== false

  return (
    <div className="flex h-full min-h-0">
      <div className="min-w-0 flex-1 overflow-y-auto">{children}</div>
      {open ? (
        <div
          className={cn(
            'shrink-0 bg-surface',
            widthVar[width],
            split
              ? 'h-full border-l border-border'
              : 'fixed bottom-0 right-0 top-[var(--header-h)] z-[var(--z-drawer)] shadow-ds-lg',
          )}
        >
          {panel}
        </div>
      ) : null}
    </div>
  )
}
