import { Button } from './Button'
import { OutcomeNotice } from './OutcomeNotice'
import { useState } from 'react'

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

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-text/40"
        aria-label="닫기"
        onClick={onClose}
        disabled={pending}
      />
      <div className="relative w-full max-w-sm rounded-ds border border-border bg-surface p-5 shadow-sm">
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {description ? (
          <p className="mt-2 text-sm text-text-secondary">{description}</p>
        ) : null}
        {outcomes && outcomes.length > 0 ? (
          <OutcomeNotice
            className="mt-3"
            title={outcomeTitle}
            items={outcomes}
            tone={danger ? 'danger' : 'neutral'}
          />
        ) : null}
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={pending}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size="sm"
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
