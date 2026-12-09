import type { ReactNode } from 'react'

/**
 * 대시보드 두 칸 줄 — 넓은 화면(xl)에서만 7:5로 나누고, 그보다 좁으면 위아래로 쌓는다.
 * 표가 든 칸은 5/12 너비(lg)에서 열이 잘려서 `BentoGrid`(lg 분할) 대신 쓴다.
 */
export function SplitRow({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="min-w-0 xl:col-span-7">{left}</div>
      <div className="min-w-0 xl:col-span-5">{right}</div>
    </div>
  )
}
