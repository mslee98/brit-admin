import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FieldHint,
  FormStack,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import { bankActionCopy, bankLabels } from '@/features/banks/lib/banksCopy'
import { banksApi } from '@/shared/api/banks'
import { formatApiError } from '@/shared/api/types'
import type { Bank } from '@/shared/types/bank'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export function DeactivateBankDrawer({
  open,
  bank,
  onClose,
  onDone,
}: {
  open: boolean
  bank: Bank
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const toast = useToast()
  const copy = bankActionCopy.deactivate
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setReason(EMPTY_REASON)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () => banksApi.deactivate(bank.id, reason.detail.trim()),
  })

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={copy.drawerTitle}
        description={copy.drawerDescription}
        size="md"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={reason.detail.trim().length < 5}
              onClick={() => setConfirmOpen(true)}
            >
              {copy.nextLabel}
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice items={[...copy.outcomes]} tone={copy.outcomeTone} />
          <ImpactSummary
            items={[
              { label: '은행', value: bank.name },
              { label: '코드', value: bank.code },
              { label: '현재 상태', value: '활성 → 비활성' },
            ]}
          />
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '운영 종료' },
              { value: 'INTEG', label: '연동 이슈' },
              { value: 'OTHER', label: '기타' },
            ]}
            onChange={setReason}
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmOpen}
        title={copy.confirmTitle}
        description={copy.confirmDescription}
        outcomes={[...copy.outcomes]}
        confirmLabel={copy.confirmLabel}
        danger
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await mutation.mutateAsync()
            await onDone()
            toast.success(copy.successToast)
            setConfirmOpen(false)
            onClose()
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
}

export function ActivateBankDrawer({
  open,
  bank,
  onClose,
  onDone,
}: {
  open: boolean
  bank: Bank
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const toast = useToast()
  const copy = bankActionCopy.activate
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const hasIcon = Boolean(bank.iconKey && bank.svgFilename)

  useEffect(() => {
    if (!open) return
    setReason(EMPTY_REASON)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () => banksApi.activate(bank.id, reason.detail.trim()),
  })

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={copy.drawerTitle}
        description={copy.drawerDescription}
        size="md"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!hasIcon || reason.detail.trim().length < 5}
              onClick={() => setConfirmOpen(true)}
            >
              {copy.nextLabel}
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice items={[...copy.outcomes]} tone={copy.outcomeTone} />
          <ImpactSummary
            items={[
              { label: '은행', value: bank.name },
              { label: '코드', value: bank.code },
              { label: '현재 상태', value: '비활성 → 활성' },
            ]}
          />
          {!hasIcon ? (
            <FieldHint tone="warning">{bankLabels.iconRequiredHint}</FieldHint>
          ) : null}
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '지원 시작' },
              { value: 'PROD', label: '상품·연동' },
              { value: 'OTHER', label: '기타' },
            ]}
            onChange={setReason}
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmOpen}
        title={copy.confirmTitle}
        description={copy.confirmDescription}
        outcomes={[...copy.outcomes]}
        confirmLabel={copy.confirmLabel}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await mutation.mutateAsync()
            await onDone()
            toast.success(copy.successToast)
            setConfirmOpen(false)
            onClose()
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
}
