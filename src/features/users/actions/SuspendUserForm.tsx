import {
  Button,
  ConfirmDialog,
  DataNotice,
  ImpactSummary,
  OutcomeNotice,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import type { ActionFormProps } from '@/shared/lib/actionFrame'
import { userImpactItems } from '@/features/users/lib/userImpact'
import { formatApiError } from '@/shared/api/types'
import { usersApi } from '@/shared/api/users'
import type { UserOpsSnapshot } from '@/shared/types/user'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

const REASON_MIN = 5

const EMPTY_REASON: ReasonFieldValue = {
  category: 'RISK',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

type Props = ActionFormProps & {
  userId: string
  userName: string
  opsSnapshot: UserOpsSnapshot | undefined
  onChanged: () => Promise<void>
}

/** 이용 정지 — 영향 범위 → 사유(5자 이상) → danger 확인 */
export function SuspendUserForm({
  userId,
  userName,
  opsSnapshot,
  onChanged,
  onClose,
  buttonSize = 'sm',
  children,
}: Props) {
  const toast = useToast()
  const [reason, setReason] = useState<ReasonFieldValue>(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const detail = reason.detail.trim()

  const suspend = useMutation({
    mutationFn: () => usersApi.suspend(userId, detail),
  })

  const body = (
    <div className="space-y-3">
      {opsSnapshot?.provisional ? (
        <DataNotice className="mb-0">
          영향 수치는 샘플이에요. 실제 운영 전 확인해 주세요.
        </DataNotice>
      ) : null}
      <OutcomeNotice
        tone="danger"
        items={[
          '신규 주문·로그인이 막혀요.',
          '진행 중 거래·분쟁은 별도 확인이 필요해요.',
          '정지 해제로 되돌릴 수 있어요.',
        ]}
      />
      <ImpactSummary items={userImpactItems(opsSnapshot)} />
      <ReasonField
        value={reason}
        categories={[
          { value: 'RISK', label: '위험 거래 조사' },
          { value: 'KYC', label: '실명·본인 확인' },
          { value: 'OPS', label: '운영 정책 위반' },
        ]}
        onChange={setReason}
      />
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  )

  const footer = (
    <Button
      variant="danger"
      size={buttonSize}
      disabled={detail.length < REASON_MIN}
      onClick={() => {
        setError('')
        setConfirmOpen(true)
      }}
    >
      정지 확인
    </Button>
  )

  const dialogs = (
    <ConfirmDialog
      open={confirmOpen}
      title="이용을 정지할까요?"
      description={`${userName} · 신규 주문·로그인이 차단되고 감사 로그가 기록돼요.`}
      confirmLabel="정지"
      danger
      outcomes={['정지 해제로 되돌릴 수 있어요.', `사유: ${detail}`]}
      error={error}
      onClose={() => setConfirmOpen(false)}
      onConfirm={async () => {
        setError('')
        try {
          await suspend.mutateAsync()
        } catch (e) {
          setError(formatApiError(e))
          throw e
        }
        await onChanged()
        toast.success('이용을 정지했어요.')
        onClose()
      }}
    />
  )

  return children({
    body,
    footer,
    footerHint: <span>사유는 {REASON_MIN}자 이상</span>,
    dialogs,
    requestClose: onClose,
  })
}
