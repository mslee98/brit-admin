import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  DefinitionList,
  FormStack,
  ImpactSummary,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import {
  BANK_CHANGE_REASON_CATEGORIES,
  EMPTY_BANK_CHANGE_REASON,
  bankChangeLabels,
} from '@/features/users/lib/bankCopy'
import { usersApi } from '@/shared/api/users'
import { formatApiError } from '@/shared/api/types'
import { formatAccountNumber, formatDateTime } from '@/shared/lib/utils'
import type { AdminBankAccountSummary } from '@/shared/types/user'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

type Mode = 'approve' | 'reject'

type Props = {
  open: boolean
  /** 상세에서 승인/거절 버튼을 나눈 경우. 큐에서는 생략 → Drawer 안에서 선택 */
  mode?: Mode
  userId: string
  pendingAccount: AdminBankAccountSummary
  activeAccount: AdminBankAccountSummary | null
  onClose: () => void
  onDone?: () => Promise<void>
}

function accountLine(account: AdminBankAccountSummary | null): string {
  if (!account) return '—'
  const bank = account.bankName ?? account.bankCode
  return `${bank} · ${formatAccountNumber(account)}`
}

export function BankAccountChangeDrawer({
  open,
  mode: lockedMode,
  userId,
  pendingAccount,
  activeAccount,
  onClose,
  onDone,
}: Props) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [mode, setMode] = useState<Mode | null>(lockedMode ?? null)
  const [reason, setReason] = useState<ReasonFieldValue>(EMPTY_BANK_CHANGE_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setMode(lockedMode ?? null)
    setReason(EMPTY_BANK_CHANGE_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open, lockedMode, pendingAccount.id])

  const mutation = useMutation({
    mutationFn: async () => {
      if (mode === 'approve') {
        return usersApi.approveBankAccountChange(userId, pendingAccount.id)
      }
      return usersApi.rejectBankAccountChange(
        userId,
        pendingAccount.id,
        reason.detail.trim(),
      )
    },
  })

  const isReject = mode === 'reject'
  const canSubmit =
    mode === 'approve' ||
    (mode === 'reject' && reason.detail.trim().length >= 2)

  async function invalidate() {
    await queryClient.invalidateQueries({ queryKey: ['user', userId] })
    await queryClient.invalidateQueries({
      queryKey: ['user', userId, 'opsSnapshot'],
    })
    await queryClient.invalidateQueries({ queryKey: ['bank-account-reviews'] })
    await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
  }

  const title =
    mode === 'reject'
      ? bankChangeLabels.drawerRejectTitle
      : mode === 'approve'
        ? bankChangeLabels.drawerApproveTitle
        : bankChangeLabels.pageTitle

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={title}
        description={bankChangeLabels.drawerDescription}
        size="md"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            {mode == null ? (
              <>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setMode('reject')}
                >
                  {bankChangeLabels.rejectCta}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setMode('approve')}
                >
                  {bankChangeLabels.approveCta}
                </Button>
              </>
            ) : (
              <Button
                variant={isReject ? 'danger' : 'primary'}
                size="sm"
                disabled={!canSubmit || mutation.isPending}
                onClick={() => setConfirmOpen(true)}
              >
                {isReject
                  ? bankChangeLabels.nextReject
                  : bankChangeLabels.nextApprove}
              </Button>
            )}
          </div>
        }
      >
        <FormStack gap="4">
          <DefinitionList
            dense
            items={[
              {
                label: bankChangeLabels.labelActive,
                value: accountLine(activeAccount),
              },
              {
                label: bankChangeLabels.labelPending,
                value: accountLine(pendingAccount),
              },
              {
                label: '신청 시각',
                value: formatDateTime(pendingAccount.requestedAt),
              },
              {
                label: '예금주',
                value: pendingAccount.holderName ?? '—',
              },
            ]}
          />
          {mode != null ? (
            <ImpactSummary
              items={
                isReject
                  ? [
                      {
                        label: '신청 계좌',
                        value: '거절(REJECTED)',
                      },
                      {
                        label: '현재 계좌',
                        value: '유지(ACTIVE)',
                      },
                    ]
                  : [
                      {
                        label: '신청 계좌',
                        value: '사용 중(ACTIVE)',
                      },
                      {
                        label: '이전 계좌',
                        value: '교체됨(RETIRED)',
                      },
                    ]
              }
            />
          ) : null}
          {isReject ? (
            <ReasonField
              value={reason}
              categories={BANK_CHANGE_REASON_CATEGORIES}
              minDetailLength={2}
              onChange={setReason}
            />
          ) : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title={
          isReject
            ? bankChangeLabels.rejectConfirmTitle
            : bankChangeLabels.approveConfirmTitle
        }
        description={
          isReject
            ? bankChangeLabels.rejectConfirmDescription
            : bankChangeLabels.approveConfirmDescription
        }
        confirmLabel={
          isReject ? bankChangeLabels.rejectCta : bankChangeLabels.approveCta
        }
        danger={isReject}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await mutation.mutateAsync()
            if (onDone) {
              await onDone()
            }
            await invalidate()
            toast.success(
              isReject
                ? bankChangeLabels.rejectSuccess
                : bankChangeLabels.approveSuccess,
            )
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
