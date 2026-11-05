import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  useToast,
} from '@/design-system'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

type FormValues = {
  code: string
  name: string
  contactName: string
  contactPhone: string
  contactEmail: string
  contactTelegram: string
  memo: string
}

const EMPTY: FormValues = {
  code: '',
  name: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  contactTelegram: '',
  memo: '',
}

export function CreatePartnerDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (partnerId: string) => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [values, setValues] = useState(EMPTY)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setValues(EMPTY)
    setConfirmOpen(false)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      partnersApi.create({
        code: values.code.trim(),
        name: values.name.trim(),
        contactName: values.contactName.trim(),
        contactPhone: values.contactPhone.trim(),
        contactEmail: values.contactEmail.trim(),
        contactTelegram: values.contactTelegram.trim() || null,
        memo: values.memo.trim() || null,
      }),
  })

  const canSubmit =
    values.code.trim().length >= 2 &&
    values.name.trim().length >= 1 &&
    values.contactName.trim().length >= 1 &&
    values.contactPhone.trim().length >= 1 &&
    values.contactEmail.trim().includes('@') &&
    !mutation.isPending

  function patch(partial: Partial<FormValues>) {
    setValues((v) => ({ ...v, ...partial }))
  }

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="업체 등록"
        description="등록 즉시 활성 상태가 돼요."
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
              등록하기
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <FormField label="업체 코드" hint="영문·숫자·_- (생성 후 변경 불가)">
            <Input
              value={values.code}
              onChange={(e) => patch({ code: e.target.value.toUpperCase() })}
              placeholder="SHOP_A"
            />
          </FormField>
          <FormField label="업체명">
            <Input
              value={values.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </FormField>
          <FormField label="담당자 이름">
            <Input
              value={values.contactName}
              onChange={(e) => patch({ contactName: e.target.value })}
            />
          </FormField>
          <FormField label="담당자 연락처">
            <Input
              value={values.contactPhone}
              onChange={(e) => patch({ contactPhone: e.target.value })}
            />
          </FormField>
          <FormField label="담당자 이메일">
            <Input
              value={values.contactEmail}
              onChange={(e) => patch({ contactEmail: e.target.value })}
            />
          </FormField>
          <FormField label="담당자 텔레그램" hint="선택">
            <Input
              value={values.contactTelegram}
              onChange={(e) => patch({ contactTelegram: e.target.value })}
              placeholder="@handle"
            />
          </FormField>
          <FormField label="메모" hint="접수 채널·일시 등">
            <Input
              value={values.memo}
              onChange={(e) => patch({ memo: e.target.value })}
            />
          </FormField>
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="업체를 등록할까요?"
        description={`${values.name.trim() || '업체'}를 활성 상태로 등록해요.`}
        confirmLabel="등록"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            const created = await mutation.mutateAsync()
            await queryClient.invalidateQueries({ queryKey: ['partners'] })
            toast.success('업체를 등록했어요.')
            setConfirmOpen(false)
            onClose()
            onCreated(created.id)
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
