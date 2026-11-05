import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormStack,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import {
  PARTNER_REASON_CATEGORIES,
  partnerActionCopy,
  partnerStatusLabel,
} from '@/features/partners/lib/partnersCopy'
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

type Action = 'suspend' | 'resume' | 'terminate'

export function PartnerStatusDrawer({
  open,
  action,
  partner,
  onClose,
  onDone,
}: {
  open: boolean
  action: Action
  partner: Partner
  onClose: () => void
  onDone?: () => Promise<void>
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const copy = partnerActionCopy[action]

  useEffect(() => {
    if (!open) return
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open, action])

  const mutation = useMutation({
    mutationFn: () => {
      const reasonText = reason.detail.trim()
      if (action === 'suspend') return partnersApi.suspend(partner.id, reasonText)
      if (action === 'resume') return partnersApi.resume(partner.id, reasonText)
      return partnersApi.terminate(partner.id, reasonText)
    },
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
              variant={copy.danger ? 'danger' : 'primary'}
              size="sm"
              disabled={reason.detail.trim().length < 5 || mutation.isPending}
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
              { label: '업체', value: partner.name },
              { label: '코드', value: partner.code },
              {
                label: '현재 상태',
                value:
                  action === 'terminate'
                    ? `${partnerStatusLabel(partner.status)} → 종료`
                    : copy.statusTransition,
              },
            ]}
          />
          <ReasonField
            value={reason}
            categories={PARTNER_REASON_CATEGORIES}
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
        danger={Boolean(copy.danger)}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await mutation.mutateAsync()
            if (onDone) {
              await onDone()
            } else {
              await queryClient.invalidateQueries({
                queryKey: ['partner', partner.id],
              })
              await queryClient.invalidateQueries({ queryKey: ['partners'] })
            }
            toast.success(copy.successToast)
            setConfirmOpen(false)
            onClose()
          } catch (err) {
            setError(formatApiError(err))
            throw err
          }
        }}
      />
    </>
  )
}
