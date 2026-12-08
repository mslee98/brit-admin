import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Props = {
  /** 업무 유형 (예: 계좌 변경) */
  eyebrow?: string
  /** 대상 — 사람·거래 번호 */
  title: ReactNode
  /** 상태 배지·대기 시간 */
  meta?: ReactNode
  /** 핵심 수치 1개 (금액 등) — Amount size="display" 권장 */
  highlight?: ReactNode
  /** 판단 근거 (CompareList·DefinitionList·최근 이력) */
  children: ReactNode
  /** 하단 고정 확정 영역 — ActionBar */
  actions?: ReactNode
  className?: string
}

/**
 * 판정형 업무 1건의 표준 틀: 요약 → 근거 → 하단 고정 확정.
 * 가입·계좌·충전·입금 초과·결과 확인이 같은 모양을 쓴다.
 */
export function TaskPanel({
  eyebrow,
  title,
  meta,
  highlight,
  children,
  actions,
  className,
}: Props) {
  return (
    <section className={cn('flex h-full min-h-0 flex-col bg-surface', className)}>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-6">
        <header className="mb-6">
          {eyebrow ? (
            <p className="text-label font-medium text-text-tertiary">{eyebrow}</p>
          ) : null}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h2 className="text-title font-bold tracking-[var(--letter-spacing-title)] text-text">
              {title}
            </h2>
            {meta}
          </div>
          {highlight ? <div className="mt-3">{highlight}</div> : null}
        </header>
        <div className="flex flex-col gap-[var(--space-6)]">{children}</div>
      </div>
      {actions}
    </section>
  )
}
