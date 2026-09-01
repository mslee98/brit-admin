import {
  AdminActionDrawer,
  Button,
  CheckboxField,
  ConfirmDialog,
  FormStack,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import { adminActionCopy } from '@/features/admins/lib/adminCopy'
import { adminsApi } from '@/shared/api/admins'
import { formatApiError } from '@/shared/api/types'
import type { AdminDetail } from '@/shared/types/admin'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

const copy = adminActionCopy.updatePermissions

export function UpdateAdminPermissionsDrawer({
  open,
  admin,
  onClose,
  onDone,
}: {
  open: boolean
  admin: AdminDetail
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const toast = useToast()
  const [canViewRevenue, setCanViewRevenue] = useState(
    admin.adminProfile.canViewRevenue,
  )
  const [canViewFullIdentity, setCanViewFullIdentity] = useState(
    admin.adminProfile.canViewFullIdentity,
  )
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setCanViewRevenue(admin.adminProfile.canViewRevenue)
    setCanViewFullIdentity(admin.adminProfile.canViewFullIdentity)
    setReason(EMPTY_REASON)
    setError('')
  }, [open, admin])

  const mutation = useMutation({
    mutationFn: () =>
      adminsApi.updatePermissions(admin.id, {
        canViewRevenue,
        canViewFullIdentity,
        reason: reason.detail.trim(),
      }),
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
              {
                label: '수익 조회',
                value: `${admin.adminProfile.canViewRevenue ? '허용' : '불가'} → ${canViewRevenue ? '허용' : '불가'}`,
              },
              {
                label: '신원 전체',
                value: `${admin.adminProfile.canViewFullIdentity ? '허용' : '불가'} → ${canViewFullIdentity ? '허용' : '불가'}`,
              },
            ]}
          />
          <FormStack gap="2">
            <CheckboxField
              label="수익 조회 권한"
              checked={canViewRevenue}
              onChange={setCanViewRevenue}
            />
            <CheckboxField
              label="신원 전체 조회 권한"
              checked={canViewFullIdentity}
              onChange={setCanViewFullIdentity}
            />
          </FormStack>
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '업무 배정' },
              { value: 'SEC', label: '보안·최소권한' },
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
