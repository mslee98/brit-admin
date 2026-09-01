import {
  AdminActionDrawer,
  Button,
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
import {
  adminActionCopy,
  revokeSessionsSuccessToast,
} from '@/features/admins/lib/adminCopy'
import { adminRoleLabel } from '@/features/admins/lib/adminDisplay'
import { adminsApi } from '@/shared/api/admins'
import { formatApiError } from '@/shared/api/types'
import type { AdminDetail, AdminRole } from '@/shared/types/admin'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'ORG',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export function RevokeAdminRoleDrawer({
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
  const copy = adminActionCopy.revokeRole
  const defaultRole =
    (admin.roles.includes('SYS_ADMIN')
      ? 'SYS_ADMIN'
      : admin.roles[0]) ?? 'ADMIN'
  const [role, setRole] = useState<AdminRole>(defaultRole)
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setRole(
      (admin.roles.includes('SYS_ADMIN')
        ? 'SYS_ADMIN'
        : admin.roles[0]) ?? 'ADMIN',
    )
    setReason(EMPTY_REASON)
    setError('')
  }, [open, admin])

  const mutation = useMutation({
    mutationFn: () =>
      adminsApi.revokeRole(admin.id, {
        role,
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
              variant="danger"
              size="sm"
              disabled={
                reason.detail.trim().length < 5 || admin.roles.length === 0
              }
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
              { label: '뺄 역할', value: adminRoleLabel(role) },
              { label: '로그인', value: '모두 로그아웃' },
            ]}
          />
          <FormField label="뺄 역할">
            <Select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
            >
              {admin.roles.map((r) => (
                <option key={r} value={r}>
                  {adminRoleLabel(r)}
                </option>
              ))}
            </Select>
          </FormField>
          <ReasonField
            value={reason}
            categories={[
              { value: 'ORG', label: '담당 변경' },
              { value: 'SEC', label: '보안' },
              { value: 'OPS', label: '운영' },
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
            toast.info(copy.successToast)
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

export function RevokeAdminSessionsDrawer({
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
  const copy = adminActionCopy.revokeSessions
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setReason(EMPTY_REASON)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      adminsApi.revokeSessions(admin.id, reason.detail.trim()),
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
                label: '로그인 세션',
                value: `${admin.activeSessionCount}개`,
              },
            ]}
          />
          <ReasonField
            value={reason}
            categories={[
              { value: 'SEC', label: '보안 의심' },
              { value: 'OPS', label: '운영 조치' },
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
            const result = await mutation.mutateAsync()
            await onDone()
            toast.success(revokeSessionsSuccessToast(result.revokedSessionCount))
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
