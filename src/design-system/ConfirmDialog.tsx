import { Button } from './Button'
import { OutcomeNotice } from './OutcomeNotice'
import { useEffect, useId, useRef, useState } from 'react'

type Props = {
  open: boolean
  title: string
  description?: string
  /** "이 조치를 하면" 결과 불릿 */
  outcomes?: string[]
  outcomeTitle?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  error?: string
  onConfirm: () => void | Promise<void>
  onClose: () => void
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function ConfirmDialog({
  open,
  title,
  description,
  outcomes,
  outcomeTitle = '이 조치를 하면',
  confirmLabel = '확인',
  cancelLabel = '취소',
  danger,
  error,
  onConfirm,
  onClose,
}: Props) {
  const [pending, setPending] = useState(false)
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const pendingRef = useRef(pending)
  pendingRef.current = pending
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // 열릴 때 포커스: 위험 조치는 [취소]에 — Enter 한 번으로 확정되지 않게.
  // 닫히면 열기 전 포커스로 돌려준다.
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const target = danger ? cancelRef.current : confirmRef.current
    target?.focus({ preventScroll: true })
    return () => previous?.focus?.({ preventScroll: true })
  }, [open, danger])

  // ESC·Tab — capture 단계에서 먼저 받아 아래 Drawer의 ESC 처리로 새지 않게 한다.
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        if (!pendingRef.current) onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay)]"
        aria-label="닫기"
        tabIndex={-1}
        onClick={onClose}
        disabled={pending}
      />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="relative w-full max-w-[var(--dialog-w)] rounded-[var(--radius-lg)] bg-surface p-[var(--dialog-padding)] shadow-ds-lg"
      >
        <h2
          id={titleId}
          className="text-title font-bold tracking-[var(--letter-spacing-title)] text-text"
        >
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-2 text-sm text-text-secondary">
            {description}
          </p>
        ) : null}
        {outcomes && outcomes.length > 0 ? (
          <OutcomeNotice
            className="mt-3"
            title={outcomeTitle}
            items={outcomes}
            tone={danger ? 'danger' : 'neutral'}
          />
        ) : null}
        {error ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        {/* 토스식 확인: 같은 너비 버튼 2개, 확정은 오른쪽 */}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button
            ref={cancelRef}
            variant="secondary"
            size="lg"
            block
            onClick={onClose}
            disabled={pending}
          >
            {cancelLabel}
          </Button>
          <Button
            ref={confirmRef}
            variant={danger ? 'danger' : 'primary'}
            size="lg"
            block
            disabled={pending}
            onClick={() => {
              void (async () => {
                setPending(true)
                try {
                  await onConfirm()
                  onClose()
                } catch {
                  // keep open
                } finally {
                  setPending(false)
                }
              })()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
