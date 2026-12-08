import { EmptyState } from '@/design-system'
import type { ReactNode } from 'react'
import { useTaskHref } from '@/features/workbench/tasks/useTaskHref'
import { Link } from 'react-router-dom'

export function TaskLoading() {
  return <p className="p-6 text-sm text-text-secondary">불러오는 중이에요…</p>
}

/** 이미 처리됐거나 목록에서 빠진 건 — 다음 건으로 넘어갈 수 있게 한다. */
export function TaskGone({
  title,
  description,
  onClearSelection,
}: {
  title: string
  description: string
  onClearSelection: () => void
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      actionLabel="선택 해제"
      onAction={onClearSelection}
    />
  )
}

/** 패널 안 근거 묶음 제목 */
export function TaskSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section>
      <h3 className="text-body-lg font-bold text-text">{title}</h3>
      {description ? (
        <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  )
}

/** ActionBar 왼쪽 문구 */
export function NextHint() {
  return <span>처리하면 다음 건이 자동으로 열려요.</span>
}

/** 상세 화면(조회)으로 가는 보조 링크 — 확정 버튼은 두지 않는다 */
export function TaskLink({ to, children }: { to: string; children: ReactNode }) {
  const href = useTaskHref(to)
  return (
    <Link
      to={href}
      className="inline-flex h-[var(--control-h-sm)] items-center rounded-[var(--control-radius)] px-[var(--control-px-sm)] text-label font-semibold text-text-secondary hover:bg-bg hover:text-text"
    >
      {children}
    </Link>
  )
}
