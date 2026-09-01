import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormStack,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import {
  BankFormFields,
  EMPTY_BANK_FORM,
  emptyToNull,
  validateBankForm,
  type BankFormValues,
} from '@/features/banks/lib/BankFormFields'
import { bankActionCopy } from '@/features/banks/lib/banksCopy'
import { banksApi } from '@/shared/api/banks'
import { formatApiError } from '@/shared/api/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

const copy = bankActionCopy.create

export function CreateBankDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (bankId: number) => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [values, setValues] = useState<BankFormValues>(EMPTY_BANK_FORM)
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setValues(EMPTY_BANK_FORM)
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      banksApi.create({
        code: values.code.trim(),
        name: values.name.trim(),
        iconKey: emptyToNull(values.iconKey),
        svgFilename: emptyToNull(values.svgFilename),
        dailyMaintenanceStart: emptyToNull(values.dailyMaintenanceStart),
        dailyMaintenanceEnd: emptyToNull(values.dailyMaintenanceEnd),
        regularMaintenanceRule: emptyToNull(values.regularMaintenanceRule),
        maintenanceNote: emptyToNull(values.maintenanceNote),
        sortOrder: Number(values.sortOrder),
        reason: reason.detail.trim(),
      }),
  })

  const formError = validateBankForm(values, { requireCode: true })
  const canSubmit =
    !formError && reason.detail.trim().length >= 5 && !mutation.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={copy.drawerTitle}
        description={copy.drawerDescription}
        size="lg"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => {
                setError('')
                setConfirmOpen(true)
              }}
            >
              {copy.nextLabel}
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice items={[...copy.outcomes]} tone={copy.outcomeTone} />
          <BankFormFields
            values={values}
            onChange={setValues}
            showCode
          />
          {formError ? (
            <p className="text-sm text-danger">{formError}</p>
          ) : null}
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '운영' },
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
            const created = await mutation.mutateAsync()
            await queryClient.invalidateQueries({ queryKey: ['banks'] })
            toast.success(copy.successToast)
            setConfirmOpen(false)
            onClose()
            onCreated(created.id)
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
}
