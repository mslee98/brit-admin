import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
  FormStack,
} from '@/design-system'
import { adminActionCopy } from '@/features/admins/lib/adminCopy'
import { adminRoleLabel } from '@/features/admins/lib/adminDisplay'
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

export function DeactivateAdminDrawer({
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
  const copy = adminActionCopy.deactivate
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setReason(EMPTY_REASON)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () => adminsApi.deactivate(admin.id, reason.detail.trim()),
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
              { label: '대상', value: admin.loginId },
              {
                label: '로그인 기기',
                value: `${admin.activeSessionCount}개 종료`,
              },
              {
                label: '역할',
                value:
                  admin.roles.map(adminRoleLabel).join(', ') || '—',
              },
            ]}
          />
          <ReasonField
            value={reason}
            categories={[
              { value: 'OPS', label: '업무 종료' },
              { value: 'SEC', label: '보안' },
              { value: 'ORG', label: '인사·조직' },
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

export function ActivateAdminDrawer({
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
  const copy = adminActionCopy.activate
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setReason(EMPTY_REASON)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () => adminsApi.activate(admin.id, reason.detail.trim()),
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
              { label: '대상', value: admin.loginId },
              { label: '사용자 상태', value: admin.status },
              {
                label: '역할',
                value:
                  admin.roles.map(adminRoleLabel).join(', ') || '없음',
              },
            ]}
          />
          <ReasonField
            value={reason}
            categories={[{ value: 'OPS', label: '업무 복귀' }]}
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
