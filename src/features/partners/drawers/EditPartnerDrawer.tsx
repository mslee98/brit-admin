import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,

  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import { PARTNER_REASON_CATEGORIES } from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type { Partner } from '@/shared/types/partner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export function EditPartnerDrawer({
  open,
  partner,
  onClose,
}: {
  open: boolean
  partner: Partner
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [name, setName] = useState(partner.name)
  const [contactName, setContactName] = useState(partner.contactName)
  const [contactPhone, setContactPhone] = useState(partner.contactPhone)
  const [contactEmail, setContactEmail] = useState(partner.contactEmail)
  const [contactTelegram, setContactTelegram] = useState(
    partner.contactTelegram ?? '',
  )
  const [memo, setMemo] = useState(partner.memo ?? '')
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setName(partner.name)
    setContactName(partner.contactName)
    setContactPhone(partner.contactPhone)
    setContactEmail(partner.contactEmail)
    setContactTelegram(partner.contactTelegram ?? '')
    setMemo(partner.memo ?? '')
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open, partner])

  const mutation = useMutation({
    mutationFn: () =>
      partnersApi.update(partner.id, {
        name: name.trim(),
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        contactTelegram: contactTelegram.trim() || null,
        memo: memo.trim() || null,
        reason: reason.detail.trim(),
      }),
  })

  const canSubmit =
    name.trim().length >= 1 &&
    contactName.trim().length >= 1 &&
    contactPhone.trim().length >= 1 &&
    contactEmail.trim().includes('@') &&
    reason.detail.trim().length >= 5 &&
    !mutation.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="업체 정보 수정"
        description={`코드 ${partner.code}는 변경할 수 없어요.`}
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
              onClick={() => setConfirmOpen(true)}
            >
              저장
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <FormField label="업체명">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="담당자 이름">
            <Input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
          </FormField>
          <FormField label="담당자 연락처">
            <Input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </FormField>
          <FormField label="담당자 이메일">
            <Input
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </FormField>
          <FormField label="담당자 텔레그램">
            <Input
              value={contactTelegram}
              onChange={(e) => setContactTelegram(e.target.value)}
            />
          </FormField>
          <FormField label="메모">
            <Input value={memo} onChange={(e) => setMemo(e.target.value)} />
          </FormField>
          <ReasonField
            value={reason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="업체 정보를 저장할까요?"
        confirmLabel="저장"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: ['partner', partner.id],
            })
            await queryClient.invalidateQueries({ queryKey: ['partners'] })
            toast.success('업체 정보를 저장했어요.')
            setConfirmOpen(false)
            onClose()
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
