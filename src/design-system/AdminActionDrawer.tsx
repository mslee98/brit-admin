import { Button } from './Button'
import { cn } from '@/shared/lib/utils'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

type DrawerSize = 'sm' | 'md' | 'lg'
type DrawerChrome = 'default' | 'none'

type Props = {
  open: boolean
  title?: string
  description?: string
  size?: DrawerSize
  /** `none` lets the child own header/footer (Inbox Inspector). */
  chrome?: DrawerChrome
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
}

const sizeClass: Record<DrawerSize, string> = {
  sm: 'w-[min(100%,var(--drawer-w-sm))]',
  md: 'w-[min(100%,var(--drawer-w-md))]',
  lg: 'w-[min(100%,var(--drawer-w-lg))]',
}

/** Keep in sync with --duration-drawer in tokens.css */
export const DRAWER_MOTION_MS = 200

function getDrawerMotionMs(): number {
  if (typeof window === 'undefined') return DRAWER_MOTION_MS
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 0
    : DRAWER_MOTION_MS
}

/**
 * Right-side admin action drawer with enter/exit slide + overlay fade.
 * Uses inline `transform` (not Tailwind translate) so transition always runs on
 * the same CSS property across Tailwind v4.
 */
export function AdminActionDrawer({
  open,
  title,
  description,
  size = 'md',
  chrome = 'default',
  children,
  footer,
  onClose,
}: Props) {
  const titleId = useId()
  const descriptionId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const onCloseRef = useRef(onClose)
  const labelledBy = chrome === 'default' && title ? titleId : undefined
  const label = chrome === 'none' ? title || '상담 정보' : undefined
  const [mounted, setMounted] = useState(open)
  const [entered, setEntered] = useState(false)
  const closingRef = useRef(false)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const requestClose = useCallback(() => {
    if (closingRef.current) return
    // Allow close once mounted (even mid-enter) so UX never feels stuck.
    if (!mounted) return
    closingRef.current = true
    onCloseRef.current()
  }, [mounted])

  useEffect(() => {
    if (open) {
      closingRef.current = false
      setMounted(true)
      setEntered(false)
      const ms = getDrawerMotionMs()
      // Defer enter so the closed transform paints first, then animates in.
      const timer = window.setTimeout(() => setEntered(true), ms === 0 ? 0 : 16)
      return () => window.clearTimeout(timer)
    }

    setEntered(false)
    const ms = getDrawerMotionMs()
    if (ms === 0) {
      setMounted(false)
      return
    }
    const timer = window.setTimeout(() => setMounted(false), ms)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted])

  useEffect(() => {
    if (!open || !entered) return
    if (chrome === 'none') {
      panelRef.current?.focus({ preventScroll: true })
      return
    }
    closeRef.current?.focus({ preventScroll: true })
  }, [open, entered, chrome])

  useEffect(() => {
    if (!mounted) return
    function onKeyDown(e: KeyboardEvent) {
      // 위에 뜬 확인 창이 먼저 처리했으면 Drawer는 닫지 않는다.
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      requestClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mounted, requestClose])

  if (!mounted) return null

  const overlayStyle: CSSProperties = {
    opacity: entered ? 1 : 0,
    transition: `opacity var(--duration-drawer) var(--ease-drawer)`,
  }

  const panelStyle: CSSProperties = {
    // Explicit transform — do not use Tailwind translate-* (v4 uses `translate`
    // property, which would not animate under `transition: transform`).
    transform: entered ? 'translateX(0)' : 'translateX(100%)',
    transition: `transform var(--duration-drawer) var(--ease-drawer)`,
  }

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)]" role="presentation">
      <button
        type="button"
        className={cn(
          'ds-drawer-overlay absolute inset-0 bg-[var(--overlay)]',
          !entered && 'pointer-events-none',
        )}
        style={overlayStyle}
        aria-label="닫기"
        tabIndex={-1}
        onClick={requestClose}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={label}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={chrome === 'none' ? -1 : undefined}
        className={cn(
          'ds-drawer-panel absolute right-0 top-0 flex h-full max-w-full flex-col bg-surface shadow-ds-lg outline-none will-change-transform',
          sizeClass[size],
        )}
        style={panelStyle}
      >
        {chrome === 'default' ? (
          <header className="px-6 pb-2 pt-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="text-title font-bold tracking-[var(--letter-spacing-title)] text-text"
                >
                  {title}
                </h2>
                {description ? (
                  <p
                    id={descriptionId}
                    className="mt-1 text-sm text-text-secondary"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
              <Button
                ref={closeRef}
                variant="ghost"
                size="sm"
                onClick={requestClose}
              >
                닫기
              </Button>
            </div>
          </header>
        ) : null}
        <div
          className={cn(
            'min-h-0 flex-1',
            chrome === 'none'
              ? 'flex flex-col overflow-hidden'
              : 'overflow-y-auto px-6 py-4',
          )}
        >
          {children}
        </div>
        {footer ? (
          <footer className="border-t border-border px-6 py-4">{footer}</footer>
        ) : null}
      </aside>
    </div>
  )
}
