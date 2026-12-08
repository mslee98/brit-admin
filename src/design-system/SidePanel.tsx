import { cn } from '@/shared/lib/utils'
import { ArrowLeft, ArrowUpRight, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  /** 스크린 리더용 이름 (예: "가입 심사") */
  label: string
  /** 유형·식별자 한 줄 */
  eyebrow?: ReactNode
  title: ReactNode
  /** 상태 배지·대기 시간 */
  meta?: ReactNode
  /** 작업 단계에서만 — 있으면 [← 뒤로]가 보이고 Esc가 패널 대신 단계를 닫는다 */
  onBack?: () => void
  onClose: () => void
  /** 탭이 많은 전체 화면(360)으로 가는 링크 */
  expandTo?: string
  /** 하단 고정 확정 영역 — 확정 버튼은 여기 한 곳에만 */
  footer?: ReactNode
  /** footer 왼쪽 보조 문구 */
  footerHint?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * 목록 옆 비모달 패널 (docs/list-side-panel-design.md §2).
 * 오버레이를 깔지 않아 목록 스크롤·검색·다른 행 선택이 그대로 된다.
 * 배치는 `ListDetailLayout`이 맡고, 이 컴포넌트는 패널 안쪽만 그린다.
 */
export function SidePanel({
  label,
  eyebrow,
  title,
  meta,
  onBack,
  onClose,
  expandTo,
  footer,
  footerHint,
  children,
  className,
}: Props) {
  const handlers = useRef({ onBack, onClose })
  handlers.current = { onBack, onClose }

  // Esc: 확인 창(capture에서 preventDefault)이 먼저, 그다음 작업 단계 → 패널.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (document.querySelector('[aria-modal="true"]')) return
      e.preventDefault()
      const { onBack: back, onClose: close } = handlers.current
      if (back) back()
      else close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <aside
      // 작업 단계(← 뒤로가 있는 상태)면 표의 ↑/↓ 행 이동을 막는다 — 입력 중인 내용 보호
      data-side-panel-step={onBack ? 'true' : undefined}
      aria-label={label}
      className={cn('flex h-full min-h-0 flex-col bg-surface', className)}
    >
      <header className="shrink-0 px-6 pb-4 pt-5">
        <div className="flex h-8 items-center justify-between gap-2">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="-ml-2 inline-flex h-8 items-center gap-1 rounded-[var(--control-radius)] px-2 text-label font-semibold text-text-secondary hover:bg-bg hover:text-text"
            >
              <ArrowLeft size={16} strokeWidth={2} aria-hidden />
              뒤로
            </button>
          ) : (
            <p className="min-w-0 truncate text-label font-medium text-text-tertiary">
              {eyebrow}
            </p>
          )}
          <div className="flex shrink-0 items-center gap-1">
            {expandTo ? (
              <Link
                to={expandTo}
                aria-label="전체 화면으로 열기"
                title="전체 화면으로 열기"
                className="inline-flex size-8 items-center justify-center rounded-[var(--control-radius)] text-text-tertiary hover:bg-bg hover:text-text"
              >
                <ArrowUpRight size={18} strokeWidth={2} />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="패널 닫기"
              title="닫기 (Esc)"
              className="inline-flex size-8 items-center justify-center rounded-[var(--control-radius)] text-text-tertiary hover:bg-bg hover:text-text"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h2 className="text-title font-bold tracking-[var(--letter-spacing-title)] text-text">
            {title}
          </h2>
          {meta}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>

      {footer ? (
        <footer className="flex min-h-[var(--action-bar-h)] shrink-0 items-center justify-between gap-3 border-t border-border px-6 py-3">
          <div className="min-w-0 text-sm text-text-tertiary">{footerHint}</div>
          <div className="flex shrink-0 items-center gap-2">{footer}</div>
        </footer>
      ) : null}
    </aside>
  )
}
