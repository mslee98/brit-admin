import type { ReactNode } from 'react'

/**
 * 넓은 표를 좁은 칸에 둘 때 가로 스크롤 — `DataTable`은 머리줄 고정 때문에 넘치는 부분을 자른다.
 * `minWidth`보다 좁아지면 표 전체가 옆으로 밀린다.
 */
export function ScrollX({
  minWidth,
  children,
}: {
  minWidth: string
  children: ReactNode
}) {
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth }}>{children}</div>
    </div>
  )
}
