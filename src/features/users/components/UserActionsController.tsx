import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  DataNotice,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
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

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export const UserActionsController = forwardRef<
  UserActionsControllerHandle,
  Props
>(function UserActionsController({ user, opsSnapshot, onChanged }, ref) {
  const toast = useToast()
  const provisional = Boolean(opsSnapshot?.provisional)
  const [suspendOpen, setSuspendOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [unsuspendOpen, setUnsuspendOpen] = useState(false)
  const [sessionOpen, setSessionOpen] = useState(false)
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false)
  const [confirmWithdrawOpen, setConfirmWithdrawOpen] = useState(false)
  const [confirmSessionsOpen, setConfirmSessionsOpen] = useState(false)
  const [suspendReason, setSuspendReason] = useState<ReasonFieldValue>({
    ...EMPTY_REASON,
    category: 'RISK',
  })
  const [withdrawReason, setWithdrawReason] =
    useState<ReasonFieldValue>(EMPTY_REASON)
  const [dialogError, setDialogError] = useState('')

  useImperativeHandle(ref, () => ({
    openSuspend: () => {
      setDialogError('')
      setSuspendReason({ ...EMPTY_REASON, category: 'RISK' })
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
      setWithdrawReason(EMPTY_REASON)
      setWithdrawOpen(true)
    },
  }))

  const suspend = useMutation({
    mutationFn: (reason: string) => usersApi.suspend(user.id, reason),
    onSuccess: async () => {
      await onChanged()
      toast.success('이용을 정지했어요.')
    },
  })

  const unsuspend = useMutation({
    mutationFn: () => usersApi.unsuspend(user.id),
    onSuccess: async () => {
      await onChanged()
      toast.success('정지를 해제했어요.')
    },
  })

  const withdraw = useMutation({
    mutationFn: (reason: string) => usersApi.withdraw(user.id, reason),
    onSuccess: async () => {
      await onChanged()
      toast.success('강제 탈퇴를 처리했어요.')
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
      label: '로그인 기기',
      value: formatOpsCount(opsSnapshot?.activeSessions, '대', provisional),
    },
  ]

  return (
    <>
      <AdminActionDrawer
        open={suspendOpen}
        title="이용 정지"
        description="영향 범위를 확인하고 정지 사유를 기록해요."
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
              영향 수치는 샘플이에요. 실제 운영 전 확인해 주세요.
            </DataNotice>
          ) : null}
          <OutcomeNotice
            tone="danger"
            items={[
              '신규 주문·로그인이 막혀요.',
              '진행 중 거래·분쟁은 별도 확인이 필요해요.',
              '이용 재개로 되돌릴 수 있어요.',
            ]}
          />
          <ImpactSummary items={impactItems} />
          <ReasonField
            value={suspendReason}
            categories={[
              { value: 'RISK', label: '위험 거래 조사' },
              { value: 'KYC', label: '실명·본인 확인' },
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
        title="로그인 기기 관리"
        description="지금 로그인된 기기를 확인하고 전부 종료할 수 있어요."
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
              onClick={() => setConfirmSessionsOpen(true)}
            >
              전부 종료 확인
            </Button>
          </div>
        }
      >
        <OutcomeNotice
          tone="warning"
          items={[
            '모든 기기에서 바로 로그아웃돼요.',
            '사용자는 다시 로그인해야 해요.',
            '기기별 개별 종료는 아직 준비 중이에요.',
          ]}
        />
        <div className="mt-3">
        <ImpactSummary
          title="현재 로그인 기기"
          items={[
            {
              label: '로그인된 기기',
              value: formatOpsCount(
                opsSnapshot?.activeSessions,
                '대',
                provisional,
              ),
            },
            {
              label: '최근 로그인',
              value: formatDateTime(user.lastLoginAt),
            },
            {
              label: '결제 비밀번호 잠금',
              value: opsSnapshot?.needsPinUnlock ? '예' : '아니오',
            },
            {
              label: '기기 위험도',
              value: user.status === 'SUSPENDED' ? '점검 필요' : '정상',
            },
          ]}
        />
        </div>
        {dialogError ? (
          <p className="mt-3 text-sm text-danger">{dialogError}</p>
        ) : null}
      </AdminActionDrawer>

      <AdminActionDrawer
        open={withdrawOpen}
        title="강제 탈퇴"
        description="되돌리기 어려운 조치예요. 사유를 남긴 뒤 최종 확인해 주세요."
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
              disabled={withdrawReason.detail.trim().length < 5}
              onClick={() => setConfirmWithdrawOpen(true)}
            >
              최종 확인
            </Button>
          </div>
        }
      >
        {provisional ? (
          <DataNotice className="mb-3">영향 수치는 샘플이에요.</DataNotice>
        ) : null}
        <OutcomeNotice
          tone="danger"
          items={[
            '계정은 탈퇴 처리되고 다시 쓰기 어려워요.',
            '로그인·거래·업체 연결이 끊겨요.',
            '복구 절차는 별도 운영 정책이 필요해요.',
          ]}
        />
        <div className="mt-3">
          <ImpactSummary items={impactItems} />
        </div>
        <div className="mt-3">
          <ReasonField
            value={withdrawReason}
            categories={[
              { value: 'RISK', label: '위험·부정 이용' },
              { value: 'OPS', label: '운영 요청' },
              { value: 'OTHER', label: '기타' },
            ]}
            onChange={setWithdrawReason}
          />
        </div>
        {dialogError ? (
          <p className="mt-3 text-sm text-danger">{dialogError}</p>
        ) : null}
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmSuspendOpen}
        title="이용 정지를 확정할까요?"
        description="신규 주문·로그인이 차단되고 감사 로그가 기록돼요."
        confirmLabel="정지 확정"
        danger
        outcomes={[
          '이용 재개로 되돌릴 수 있어요.',
          `사유: ${suspendReason.detail.trim()}`,
        ]}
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
        open={confirmWithdrawOpen}
        title="강제 탈퇴를 확정할까요?"
        description="이 조치는 되돌리기 어려워요."
        confirmLabel="탈퇴 확정"
        danger
        outcomes={[
          '계정·로그인·거래 이용이 종료돼요.',
          `사유: ${withdrawReason.detail.trim()}`,
        ]}
        error={dialogError}
        onClose={() => setConfirmWithdrawOpen(false)}
        onConfirm={async () => {
          setDialogError('')
          try {
            await withdraw.mutateAsync(withdrawReason.detail.trim())
            setConfirmWithdrawOpen(false)
            setWithdrawOpen(false)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />

      <ConfirmDialog
        open={confirmSessionsOpen}
        title="로그인 기기를 전부 종료할까요?"
        description="모든 기기에서 바로 로그아웃돼요."
        confirmLabel="전부 종료"
        danger
        outcomes={[
          '사용자는 다시 로그인해야 해요.',
          provisional
            ? '지금은 샘플 API라 실제 종료가 안 될 수 있어요.'
            : '종료 결과가 바로 반영돼요.',
        ]}
        error={dialogError}
        onClose={() => setConfirmSessionsOpen(false)}
        onConfirm={async () => {
          setDialogError('')
          try {
            const result = await terminateAllSessions.mutateAsync()
            await onChanged()
            if (
              result &&
              typeof result === 'object' &&
              'provisional' in result &&
              result.provisional
            ) {
              toast.info(
                '로그인 기기 API가 없어 샘플로만 처리했어요. 실제 종료는 되지 않았어요.',
              )
            } else {
              toast.success('로그인 기기를 전부 종료했어요.')
            }
            setConfirmSessionsOpen(false)
            setSessionOpen(false)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />

      <ConfirmDialog
        open={unsuspendOpen}
        title="정지를 해제할까요?"
        description="사용자가 다시 로그인할 수 있어요."
        confirmLabel="해제"
        outcomes={['이용 정지 상태가 해제돼요.']}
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
