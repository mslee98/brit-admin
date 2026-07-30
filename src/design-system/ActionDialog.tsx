import { Button } from './Button'
import { Textarea } from './Form'
import { useEffect, useState } from 'react'

type Props = {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  reasonLabel?: string
  reasonRequired?: boolean
  reasonPlaceholder?: string
  error?: string
  loading?: boolean
  onConfirm: (reason: string) => void | Promise<void>
  onClose: () => void
}

export function ActionDialog({
  open,
  title,
  description,
  confirmLabel = '확인',
  cancelLabel = '취소',
  danger,
  reasonLabel = '사유',
  reasonRequired = false,
  reasonPlaceholder,
  error,
  loading,
  onConfirm,
  onClose,
}: Props) {
  const [reason, setReason] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (open) {
      setReason('')
      setPending(false)
    }
  }, [open])

  if (!open) return null

  const canConfirm = !reasonRequired || Boolean(reason.trim())
  const busy = pending || Boolean(loading)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-text/40"
        aria-label="닫기"
        onClick={onClose}
        disabled={busy}
      />
      <div className="relative w-full max-w-sm rounded-ds border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-text">{title}</h2>
        {description ? (
          <p className="mt-2 text-sm text-text-secondary">{description}</p>
        ) : null}
        {reasonRequired ? (
          <>
            <label className="mt-4 block text-caption text-text-tertiary">
              {reasonLabel} (필수)
            </label>
            <Textarea
              className="mt-1"
              rows={3}
              value={reason}
              placeholder={reasonPlaceholder}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
          </>
        ) : null}
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={busy}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size="sm"
            disabled={!canConfirm || busy}
            onClick={() => {
              void (async () => {
                setPending(true)
                try {
                  await onConfirm(reason.trim())
                  onClose()
                } catch {
                  // caller sets error; keep dialog open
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
