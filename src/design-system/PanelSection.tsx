import type { ReactNode } from 'react'
import { SampleBadge } from './DataNotice'

/**
 * 사이드 패널 본문 구획 — 위 구분선 + 굵은 제목 (+ 오른쪽 보조 문구).
 * 첫 구획은 구분선 없이 붙는다.
 */
export function PanelSection({
  title,
  aside,
  sample = false,
  children,
}: {
  title: ReactNode
  aside?: ReactNode
  /** 샘플·임시 수치면 제목 옆에 샘플 배지 */
  sample?: boolean
  children: ReactNode
}) {
  return (
    <section className="border-t border-border pt-4 first:border-t-0 first:pt-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-body-lg font-bold text-text">
          {title}
          {sample ? <SampleBadge /> : null}
        </h3>
        {aside ? (
          <span className="text-caption text-text-tertiary">{aside}</span>
        ) : null}
      </div>
      {children}
    </section>
  )
}
