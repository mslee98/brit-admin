import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  OutcomeNotice,
  Select,
  Textarea,
  useToast,
} from '@/design-system'
import { tradesApi } from '@/shared/api/trades'
import { formatApiError } from '@/shared/api/types'
import type { AdminTradeDetail, DisputeResolution } from '@/shared/types/p2p'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

export type TradeActionKind =
  | 'late'
  | 'unpaid'
  | 'dispute'
  | 'forceComplete'
  | 'forceCancel'
  | 'resume'

const COPY: Record<
  TradeActionKind,
  {
    title: string
    description: string
    outcomes: string[]
    tone: 'neutral' | 'warning' | 'danger'
    confirm: string
    next: string
    success: string
    danger?: boolean
  }
> = {
  late: {
    title: '늦은 입금 확인',
    description:
      '입금 제한시간이 지났지만 실제 입금이 확인된 거래예요. 판매자 확인 대기로 돌려요.',
    outcomes: [
      '거래가 판매자 확인 대기로 바뀌어요.',
      '판매자 확인 제한시간이 다시 계산돼요.',
      'Coin은 바로 이전되지 않아요. 판매자가 최종 확인해야 해요.',
    ],
    tone: 'neutral',
    confirm: '늦은 입금을 확인할까요?',
    next: '확인하기',
    success: '늦은 입금을 확인했어요.',
  },
  unpaid: {
    title: '미입금 확정',
    description:
      '입금이 확인되지 않으면 거래를 취소하고 판매 Coin 예약을 해제해요.',
    outcomes: [
      '거래가 취소돼요.',
      '판매 주문의 예약 Coin이 복구돼요.',
      '재매칭 횟수가 남으면 구매 주문은 다시 매칭을 기다려요.',
    ],
    tone: 'danger',
    confirm: '미입금을 확정하고 거래를 취소할까요?',
    next: '미입금 확정',
    success: '미입금을 확정하고 거래를 취소했어요.',
    danger: true,
  },
  dispute: {
    title: '분쟁 전환',
    description:
      '직접 판단하기 어려운 거래를 분쟁으로 넘겨요. 접수한 뒤 강제 완료·취소·재개로 판결해요.',
    outcomes: [
      '거래 상태가 분쟁으로 바뀌어요.',
      '분쟁 접수가 생성돼요.',
      'Coin은 이 단계에서 이전되지 않아요.',
    ],
    tone: 'warning',
    confirm: '이 거래를 분쟁으로 전환할까요?',
    next: '분쟁 접수',
    success: '분쟁을 접수했어요.',
  },
  forceComplete: {
    title: '강제 완료',
    description:
      '구매자 입금이 확인된 경우 Coin을 이전하고 거래를 완료해요.',
    outcomes: [
      'Coin이 구매자에게 이전돼요. 되돌리기 어려워요.',
      '거래가 완료돼요.',
      '분쟁이 종료돼요.',
    ],
    tone: 'danger',
    confirm: '강제 완료할까요?',
    next: '강제 완료',
    success: '거래를 강제 완료했어요.',
    danger: true,
  },
  forceCancel: {
    title: '강제 취소',
    description:
      '입금이 없었거나 허위 신고로 판단되면 거래를 취소하고 예약을 해제해요.',
    outcomes: [
      '거래가 취소돼요.',
      '판매 Coin 예약이 복구돼요.',
      '분쟁이 종료돼요.',
    ],
    tone: 'danger',
    confirm: '강제 취소할까요?',
    next: '강제 취소',
    success: '거래를 강제 취소했어요.',
    danger: true,
  },
  resume: {
    title: '입금 대기로 재개',
    description:
      '허위 신고 등으로 입금을 다시 받을 여지가 있으면 구매자 입금 대기로 돌려요.',
    outcomes: [
      '거래가 입금 대기로 바뀌어요.',
      '입금 제한시간이 다시 계산돼요.',
      '분쟁이 종료돼요.',
    ],
    tone: 'warning',
    confirm: '입금 대기로 재개할까요?',
    next: '재개',
    success: '거래를 입금 대기로 재개했어요.',
  },
}

const DISPUTE_REASONS = [
  { value: 'ADMIN_OPENED', label: '관리자 접수' },
  { value: 'NOT_RECEIVED', label: '입금 미수신' },
  { value: 'SELLER_NO_CONFIRM', label: '판매자 미확인' },
  { value: 'WRONG_AMOUNT', label: '입금 금액이 달라요' },
  { value: 'WRONG_ACCOUNT', label: '계좌가 달라요' },
  { value: 'FALSE_REPORT', label: '허위 입금 신고' },
]

function resolutionOf(kind: TradeActionKind): DisputeResolution | null {
  if (kind === 'forceComplete') return 'FORCE_COMPLETE'
  if (kind === 'forceCancel') return 'FORCE_CANCEL'
  if (kind === 'resume') return 'RESUME'
  return null
}

export function TradeActionDrawer({
  open,
  kind,
  trade,
  onClose,
  onDone,
}: {
  open: boolean
  kind: TradeActionKind | null
  trade: Pick<AdminTradeDetail, 'id' | 'tradeNumber'>
  onClose: () => void
  onDone: () => Promise<void>
}) {
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [reasonCode, setReasonCode] = useState(DISPUTE_REASONS[0].value)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setReason('')
    setReasonCode(DISPUTE_REASONS[0].value)
    setError('')
  }, [open, kind])

  const copy = kind ? COPY[kind] : null

  const mutation = useMutation({
    mutationFn: async () => {
      if (!kind) throw new Error('missing action')
      if (kind === 'late') {
        return tradesApi.confirmLatePayment(trade.id, reason.trim())
      }
      if (kind === 'unpaid') {
        return tradesApi.confirmNonPayment(trade.id, reason.trim())
      }
      if (kind === 'dispute') {
        return tradesApi.openDispute(trade.id, {
          reasonCode,
          reason: reason.trim(),
        })
      }
      const resolution = resolutionOf(kind)
      if (!resolution) throw new Error('missing resolution')
      return tradesApi.resolveDispute(trade.id, {
        resolution,
        reason: reason.trim(),
      })
    },
  })

  if (!kind || !copy) return null

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={copy.title}
        description={copy.description}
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
              disabled={reason.trim().length < 5}
              onClick={() => setConfirmOpen(true)}
            >
              {copy.next}
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice items={[...copy.outcomes]} tone={copy.tone} />
          {kind === 'dispute' ? (
            <FormField label="사유 코드">
              <Select
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
              >
                {DISPUTE_REASONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}
          <FormField
            label="상세 사유"
            error={
              reason.trim().length > 0 && reason.trim().length < 5
                ? '상세 사유는 최소 5자 이상 입력해 주세요.'
                : undefined
            }
          >
            <Textarea
              rows={3}
              value={reason}
              placeholder="확인한 내용과 판단 근거를 적어 주세요."
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmOpen}
        title={copy.confirm}
        description={trade.tradeNumber}
        confirmLabel={copy.next}
        danger={copy.danger}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await mutation.mutateAsync()
            await onDone()
            toast.success(copy.success)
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
