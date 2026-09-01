import {
  AdminActionDrawer,
  Button,
  CheckboxField,
  ConfirmDialog,
  FormField,
  FormStack,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  Select,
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

const copy = adminActionCopy.updateProfile

export function UpdateAdminProfileDrawer({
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
  const [adminLevel, setAdminLevel] = useState(admin.adminProfile.adminLevel)
  const [isLeader, setIsLeader] = useState(admin.adminProfile.isLeader)
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setAdminLevel(admin.adminProfile.adminLevel)
    setIsLeader(admin.adminProfile.isLeader)
    setReason(EMPTY_REASON)
    setError('')
  }, [open, admin])

  const mutation = useMutation({
    mutationFn: () =>
      adminsApi.updateProfile(admin.id, {
        adminLevel,
        isLeader,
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
                label: '등급',
                value: `Lv.${admin.adminProfile.adminLevel} → Lv.${adminLevel}`,
              },
              {
                label: '리더',
                value: `${admin.adminProfile.isLeader ? '예' : '아니오'} → ${isLeader ? '예' : '아니오'}`,
              },
            ]}
          />
          <FormField label="등급">
            <Select
              value={String(adminLevel)}
              onChange={(e) => setAdminLevel(Number(e.target.value))}
            >
              <option value="1">Lv.1</option>
              <option value="2">Lv.2</option>
              <option value="3">Lv.3</option>
            </Select>
          </FormField>
          <CheckboxField
            label="리더"
            checked={isLeader}
            onChange={setIsLeader}
          />
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '운영 배정' },
              { value: 'ORG', label: '조직 변경' },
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
