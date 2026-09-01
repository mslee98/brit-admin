import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FieldHint,
  FormStack,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import {
  BankFormFields,
  emptyToNull,
  validateBankForm,
  type BankFormValues,
} from '@/features/banks/lib/BankFormFields'
import { bankActionCopy, bankLabels } from '@/features/banks/lib/banksCopy'
import { banksApi } from '@/shared/api/banks'
import { formatApiError } from '@/shared/api/types'
import type { Bank } from '@/shared/types/bank'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

const copy = bankActionCopy.update

function toFormValues(bank: Bank): BankFormValues {
  return {
    code: bank.code,
    name: bank.name,
    iconKey: bank.iconKey ?? '',
    svgFilename: bank.svgFilename ?? '',
    sortOrder: String(bank.sortOrder),
    dailyMaintenanceStart: bank.dailyMaintenanceStart?.slice(0, 5) ?? '',
    dailyMaintenanceEnd: bank.dailyMaintenanceEnd?.slice(0, 5) ?? '',
    regularMaintenanceRule: bank.regularMaintenanceRule ?? '',
    maintenanceNote: bank.maintenanceNote ?? '',
  }
}

export function EditBankDrawer({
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
  const queryClient = useQueryClient()
  const [values, setValues] = useState<BankFormValues>(() => toFormValues(bank))
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setValues(toFormValues(bank))
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open, bank])

  const mutation = useMutation({
    mutationFn: () =>
      banksApi.update(bank.id, {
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

  const formError = validateBankForm(values, { requireCode: false })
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
          <FieldHint>{bankLabels.codeImmutableHint}</FieldHint>
          <BankFormFields
            values={values}
            onChange={setValues}
            showCode
            codeReadOnly
          />
          {formError ? (
            <p className="text-sm text-danger">{formError}</p>
          ) : null}
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '운영' },
              { value: 'MAINT', label: '점검 안내' },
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
            await queryClient.invalidateQueries({ queryKey: ['banks'] })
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
