import { ConfirmDialog } from './ConfirmDialog'

type Props = {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  error?: string
  onConfirm: () => void | Promise<void>
  onClose: () => void
}

export function ConfirmationModal(props: Props) {
  return <ConfirmDialog {...props} />
}
