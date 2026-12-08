import {
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  OutcomeNotice,
  Textarea,
  useToast,
} from '@/design-system'
import { reconLabels } from '@/features/partners/lib/partnersCopy'
import { externalResultLabel } from '@/features/partners/lib/reconDisplay'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type { ActionFormProps } from '@/shared/lib/actionFrame'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { ReconciliationDetail } from '@/shared/types/partner'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

export type ReconAction = 'sync' | 'settle'

const SETTLE_REASON_MIN = 5

type Props = ActionFormProps & {
  action: ReconAction
  detail: ReconciliationDetail
  /** 처리 후 상세·목록·지표를 다시 불러온다 */
  onDone: () => Promise<void>
}

/**
 * 업체 결과 확인 조치 — 업체에 다시 조회 / 업체 결과로 확정.
 * 확정은 업체가 성공·실패로 응답한 건만 서버가 받는다(증거 없는 강제 확정 없음).
 * 둘 다 Coin이 움직일 수 있어 확인 창을 거친다. 확정은 되돌릴 수 없어 사유를 받고 danger로 묻는다.
 */
export function ReconActionForm({
  action,
  detail,
  onDone,
  onClose,
  buttonSize = 'sm',
  children,
}: Props) {
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const trimmed = reason.trim()
  const settle = action === 'settle'
  const succeeded = detail.externalResultStatus === 'SUCCEEDED'
  const locked = `${formatCoinAmount(detail.remainingLockedAmount)} Coin`

  const mutation = useMutation({
    mutationFn: () => {
      const body = { reason: trimmed || undefined }
      return settle
        ? partnersApi.settleExchange(detail.partnerId, detail.exchangeId, body)
        : partnersApi.syncExchange(detail.partnerId, detail.exchangeId, body)
    },
  })

  const outcomes = settle
    ? succeeded
      ? [
          `잠긴 ${locked}이 소진되고 전환이 완료로 바뀌어요.`,
          '사용자 지급·수수료 내역이 함께 기록돼요.',
          '되돌릴 수 없어요.',
        ]
      : [
          `잠긴 ${locked}이 사용자에게 돌아가고 실패로 확정돼요.`,
          '되돌릴 수 없어요.',
        ]
    : [
        '업체에 이 전환의 처리 결과를 다시 물어봐요.',
        '업체가 성공·실패로 답하면 그 결과로 바로 확정돼요.',
        '아직 모른다고 답하면 상태는 그대로예요.',
      ]

  const reasonValid = !settle || trimmed.length >= SETTLE_REASON_MIN

  const body = (
    <FormStack gap="4">
      <OutcomeNotice tone={settle ? 'danger' : 'neutral'} items={outcomes} />
      {settle ? (
        <p className="text-sm text-text-secondary">
          업체 결과: <strong className="text-text">{externalResultLabel(detail.externalResultStatus)}</strong>
        </p>
      ) : null}
      <FormField
        label={settle ? '사유' : '사유 (선택)'}
        hint="운영 메모와 감사 로그에 남아요."
        error={
          settle && reason.length > 0 && !reasonValid
            ? `${SETTLE_REASON_MIN}자 이상 적어 주세요.`
            : undefined
        }
      >
        <Textarea
          rows={3}
          value={reason}
          placeholder={
            settle
              ? '예: 업체 담당자 확인 — 거래 ID 기준 성공 처리됨'
              : '예: 업체 지연 응답 재확인'
          }
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </FormStack>
  )

  const footer = (
    <Button
      size={buttonSize}
      variant={settle ? 'weak' : 'secondary'}
      disabled={!reasonValid}
      onClick={() => {
        setError('')
        setConfirmOpen(true)
      }}
    >
      {settle ? '확정 확인' : '조회 확인'}
    </Button>
  )

  const dialogs = (
    <ConfirmDialog
      open={confirmOpen}
      danger={settle}
      title={settle ? '업체 결과로 확정할까요?' : '업체에 다시 조회할까요?'}
      description={`${detail.exchangeNumber} · ${detail.partnerName}`}
      confirmLabel={settle ? '확정' : '조회'}
      outcomes={outcomes}
      error={error}
      onClose={() => setConfirmOpen(false)}
      onConfirm={async () => {
        setError('')
        try {
          await mutation.mutateAsync()
        } catch (e) {
          setError(formatApiError(e))
          // 결과를 모를 수 있으니 실패해도 최신 상태를 다시 불러온다.
          void onDone().catch(() => undefined)
          throw e
        }
        toast.success(settle ? reconLabels.toastSettle : reconLabels.toastSync)
        await onDone().catch(() => undefined)
        onClose()
      }}
    />
  )

  return children({ body, footer, dialogs, requestClose: onClose })
}
