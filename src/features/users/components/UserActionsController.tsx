import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  DataNotice,
  ImpactSummary,
  ReasonField,
  useToast,
} from '@/design-system'
import {
  formatOpsCount,
  formatOpsNumber,
} from '@/features/users/lib/opsFormat'
import { formatApiError } from '@/shared/api/types'
import { usersApi } from '@/shared/api/users'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminUserDetail, UserOpsSnapshot } from '@/shared/types/user'
import { useMutation } from '@tanstack/react-query'
import {
  forwardRef,
  useImperativeHandle,
  useState,
} from 'react'

export type UserActionsControllerHandle = {
  openSuspend: () => void
  openUnsuspend: () => void
  openSessions: () => void
  openWithdraw: () => void
}

type Props = {
  user: AdminUserDetail
  opsSnapshot?: UserOpsSnapshot
  onChanged: () => Promise<void>
}

export const UserActionsController = forwardRef<
  UserActionsControllerHandle,
  Props
>(function UserActionsController({ user, opsSnapshot, onChanged }, ref) {
  const { push: toast } = useToast()
  const provisional = Boolean(opsSnapshot?.provisional)
  const [suspendOpen, setSuspendOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [unsuspendOpen, setUnsuspendOpen] = useState(false)
  const [sessionOpen, setSessionOpen] = useState(false)
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false)
  const [suspendReason, setSuspendReason] = useState({
    category: 'RISK',
    detail: '',
    userMessage: '',
    internalMemo: '',
  })
  const [dialogError, setDialogError] = useState('')

  useImperativeHandle(ref, () => ({
    openSuspend: () => {
      setDialogError('')
      setSuspendOpen(true)
    },
    openUnsuspend: () => {
      setDialogError('')
      setUnsuspendOpen(true)
    },
    openSessions: () => {
      setDialogError('')
      setSessionOpen(true)
    },
    openWithdraw: () => {
      setDialogError('')
      setWithdrawOpen(true)
    },
  }))

  const suspend = useMutation({
    mutationFn: (reason: string) => usersApi.suspend(user.id, reason),
    onSuccess: async () => {
      await onChanged()
      toast('이용을 정지했습니다.')
    },
  })

  const unsuspend = useMutation({
    mutationFn: () => usersApi.unsuspend(user.id),
    onSuccess: async () => {
      await onChanged()
      toast('정지를 해제했습니다.')
    },
  })

  const withdraw = useMutation({
    mutationFn: (reason: string) => usersApi.withdraw(user.id, reason),
    onSuccess: async () => {
      await onChanged()
      toast('강제 탈퇴를 처리했습니다.', 'neutral')
    },
  })
  const terminateAllSessions = useMutation({
    mutationFn: () => usersApi.terminateAllSessions(user.id),
  })

  const impactItems = [
    {
      label: '진행 거래',
      value: formatOpsCount(opsSnapshot?.ongoingTrades, '건', provisional),
    },
    {
      label: '잠긴 Coin',
      value: formatOpsNumber(opsSnapshot?.lockedCoin, 'Coin', provisional),
    },
    {
      label: '진행 분쟁',
      value: formatOpsCount(opsSnapshot?.ongoingDisputes, '건', provisional),
    },
    {
      label: '활성 세션',
      value: formatOpsCount(opsSnapshot?.activeSessions, '개', provisional),
    },
  ]

  return (
    <>
      <AdminActionDrawer
        open={suspendOpen}
        title="이용 정지"
        description="영향 범위를 확인하고 정지 사유를 기록합니다."
        size="md"
        onClose={() => setSuspendOpen(false)}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSuspendOpen(false)}
            >
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={suspendReason.detail.trim().length < 5}
              onClick={() => setConfirmSuspendOpen(true)}
            >
              최종 확인
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {provisional ? (
            <DataNotice className="mb-0">
              영향 수치는 샘플입니다. 실제 운영 전 확인이 필요합니다.
            </DataNotice>
          ) : null}
          <ImpactSummary items={impactItems} />
          <ReasonField
            value={suspendReason}
            categories={[
              { value: 'RISK', label: '위험 거래 조사' },
              { value: 'KYC', label: 'KYC/실명 검증' },
              { value: 'OPS', label: '운영 정책 위반' },
            ]}
            onChange={setSuspendReason}
          />
          {dialogError ? (
            <p className="text-sm text-danger">{dialogError}</p>
          ) : null}
        </div>
      </AdminActionDrawer>
      <AdminActionDrawer
        open={sessionOpen}
        title="세션 관리"
        description="활성 세션을 확인하고 개별/전체 종료를 처리합니다."
        size="md"
        onClose={() => setSessionOpen(false)}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSessionOpen(false)}
            >
              닫기
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={terminateAllSessions.isPending}
              onClick={() => {
                void (async () => {
                  setDialogError('')
                  try {
                    const result = await terminateAllSessions.mutateAsync()
                    if (
                      result &&
                      typeof result === 'object' &&
                      'provisional' in result &&
                      result.provisional
                    ) {
                      toast(
                        '세션 API가 없어 샘플 처리로 완료했습니다.',
                        'neutral',
                      )
                    } else {
                      toast('전체 세션을 종료했습니다.')
                    }
                    setSessionOpen(false)
                  } catch (e) {
                    setDialogError(formatApiError(e))
                  }
                })()
              }}
            >
              {terminateAllSessions.isPending ? '종료 중...' : '전체 세션 종료'}
            </Button>
          </div>
        }
      >
        <ImpactSummary
          title="현재 세션 현황"
          items={[
            {
              label: '활성 세션',
              value: formatOpsCount(
                opsSnapshot?.activeSessions,
                '개',
                provisional,
              ),
            },
            {
              label: '최근 로그인',
              value: formatDateTime(user.lastLoginAt),
            },
            {
              label: 'PIN 잠금',
              value: opsSnapshot?.needsPinUnlock ? '예' : '아니오',
            },
            {
              label: '기기 위험도',
              value: user.status === 'SUSPENDED' ? '점검 필요' : '정상',
            },
          ]}
        />
        {dialogError ? (
          <p className="mt-3 text-sm text-danger">{dialogError}</p>
        ) : null}
      </AdminActionDrawer>
      <AdminActionDrawer
        open={withdrawOpen}
        title="강제 탈퇴"
        description="되돌리기 어려운 조치입니다."
        size="md"
        onClose={() => setWithdrawOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWithdrawOpen(false)}
            >
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                void (async () => {
                  setDialogError('')
                  try {
                    await withdraw.mutateAsync('운영자 강제 탈퇴 처리')
                    setWithdrawOpen(false)
                  } catch (e) {
                    setDialogError(formatApiError(e))
                  }
                })()
              }}
            >
              탈퇴 처리
            </Button>
          </div>
        }
      >
        {provisional ? (
          <DataNotice className="mb-3">영향 수치는 샘플입니다.</DataNotice>
        ) : null}
        <ImpactSummary items={impactItems} />
        {dialogError ? (
          <p className="mt-3 text-sm text-danger">{dialogError}</p>
        ) : null}
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmSuspendOpen}
        title="이용 정지를 확정할까요?"
        description="신규 주문/로그인이 차단되고 감사 로그가 기록됩니다."
        confirmLabel="정지 확정"
        danger
        error={dialogError}
        onClose={() => setConfirmSuspendOpen(false)}
        onConfirm={async () => {
          setDialogError('')
          try {
            await suspend.mutateAsync(suspendReason.detail.trim())
            setConfirmSuspendOpen(false)
            setSuspendOpen(false)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />
      <ConfirmDialog
        open={unsuspendOpen}
        title="정지를 해제할까요?"
        description="사용자가 다시 로그인할 수 있습니다."
        confirmLabel="해제"
        error={dialogError}
        onClose={() => setUnsuspendOpen(false)}
        onConfirm={async () => {
          setDialogError('')
          try {
            await unsuspend.mutateAsync()
            setUnsuspendOpen(false)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
})
