import {
  AdminActionDrawer,
  Button,
  CheckboxField,
  ConfirmDialog,
  FormField,
  FormStack,
  ImpactSummary,
  Input,
  OutcomeNotice,
  Select,
  Textarea,
  useToast,
} from '@/design-system'
import { coinsApi } from '@/shared/api/coins'
import { ApiError, formatApiError } from '@/shared/api/types'
import { canCreditSellableCoin } from '@/shared/auth/session'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { CoinWallet } from '@/shared/types/coin'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

/**
 * 서버가 처리하지 않았다고 확정할 수 있는 실패인지.
 * 4xx(처리 중·키 충돌 제외)만 확정 실패로 보고 키를 새로 만든다.
 * 네트워크 오류·5xx·처리 중은 결과를 모르므로 같은 키로만 재시도한다.
 */
function isDefiniteRejection(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  if (error.statusCode >= 500) return false
  return (
    error.code !== 'REQUEST_IN_PROGRESS' &&
    error.code !== 'IDEMPOTENCY_KEY_CONFLICT'
  )
}

function addAmount(base: string, delta: string): string {
  try {
    return (BigInt(base) + BigInt(delta)).toString()
  } catch {
    return base
  }
}

export function CreditCoinDrawer({
  open,
  userId,
  userName,
  wallet,
  onClose,
  onCredited,
}: {
  open: boolean
  userId: string
  userName: string
  wallet: CoinWallet | undefined
  onClose: () => void
  onCredited: () => Promise<void>
}) {
  const toast = useToast()
  const sysAdmin = canCreditSellableCoin()
  const [amount, setAmount] = useState('')
  const [sellable, setSellable] = useState(false)
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  /** 결과를 모르는 실패 후에는 입력을 잠그고 같은 키로만 재시도한다. */
  const [outcomeUnknown, setOutcomeUnknown] = useState(false)
  /** 지급 1건(의도)당 키 1개. 요청마다 새로 만들면 응답 유실 후 재시도가 중복 지급된다. */
  const idempotencyRef = useRef<{ key: string; signature: string } | null>(
    null,
  )

  useEffect(() => {
    if (!open) return
    setAmount('')
    setSellable(false)
    setReason('')
    setError('')
    setConfirmOpen(false)
    setOutcomeUnknown(false)
    idempotencyRef.current = null
  }, [open])

  const body = {
    amount: amount.trim(),
    sellable: sysAdmin ? sellable : false,
    reason: reason.trim(),
  }
  const signature = JSON.stringify(body)

  function idempotencyKeyFor(sig: string): string {
    const current = idempotencyRef.current
    if (current && current.signature === sig) return current.key
    const next = { key: crypto.randomUUID(), signature: sig }
    idempotencyRef.current = next
    return next.key
  }

  const mutation = useMutation({
    mutationFn: (input: { body: typeof body; key: string }) =>
      coinsApi.credit(userId, input.body, input.key),
  })

  const amountValid = /^[1-9]\d*$/.test(amount.trim())
  const reasonValid = reason.trim().length >= 1 && reason.trim().length <= 1000
  const valid = amountValid && reasonValid

  const nextSellable = sellable
    ? addAmount(wallet?.sellableBalance ?? '0', amount.trim() || '0')
    : (wallet?.sellableBalance ?? '0')
  const nextNonSellable = sellable
    ? (wallet?.nonSellableBalance ?? '0')
    : addAmount(wallet?.nonSellableBalance ?? '0', amount.trim() || '0')

  function handleClose() {
    if (outcomeUnknown) {
      // 이미 지급됐을 수 있으니 닫을 때 잔액·내역을 다시 불러온다.
      void onCredited().catch(() => undefined)
    }
    onClose()
  }

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="Coin 보정"
        description={`${userName} 지갑을 보정해요. 현재는 지급만 가능하고, 차감 API는 연동 예정이에요.`}
        size="md"
        onClose={handleClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={handleClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!valid}
              onClick={() => {
                setError('')
                setConfirmOpen(true)
              }}
            >
              보정 확인
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {outcomeUnknown ? (
            <OutcomeNotice
              tone="danger"
              items={[
                '지급 결과를 확인하지 못했어요. 이미 지급됐을 수 있어요.',
                '같은 내용으로 다시 시도하면 두 번 지급되지 않아요. 그래서 입력을 잠갔어요.',
                '내용을 바꾸려면 창을 닫고 Coin 내역에서 지급 여부를 먼저 확인해 주세요.',
              ]}
            />
          ) : null}
          <OutcomeNotice
            tone="warning"
            items={[
              '조정하면 들어온 Coin·내역·잔액이 함께 갱신돼요.',
              '내역에 관리자 지급으로 남아 나중에 추적할 수 있어요.',
              sellable
                ? '판매 가능 Coin은 판매 주문에 바로 쓸 수 있어요.'
                : '판매 불가 Coin은 사용만 가능하고 판매 주문에는 쓸 수 없어요.',
            ]}
          />
          <FormField label="보정 유형">
            <Select value="CREDIT" disabled onChange={() => undefined}>
              <option value="CREDIT">지급</option>
              <option value="DEBIT">차감 (연동 예정)</option>
            </Select>
          </FormField>
          <FormField
            label="보정 금액"
            hint="양의 정수만 입력해요. 콤마는 넣지 마세요."
            error={
              amount.length > 0 && !amountValid
                ? '양의 정수만 입력해 주세요.'
                : undefined
            }
          >
            <Input
              inputMode="numeric"
              value={amount}
              placeholder="예: 500000"
              disabled={outcomeUnknown}
              onChange={(e) =>
                setAmount(e.target.value.replace(/[^\d]/g, ''))
              }
            />
          </FormField>
          <CheckboxField
            label="판매 가능 Coin으로 지급"
            checked={sysAdmin ? sellable : false}
            disabled={!sysAdmin || outcomeUnknown}
            onChange={setSellable}
          />
          {!sysAdmin ? (
            <p className="text-caption text-text-tertiary">
              판매 가능 Coin은 시스템 관리자만 지급할 수 있어요.
            </p>
          ) : null}
          <FormField
            label="사유"
            hint="내역·감사 로그에 남아요."
            error={
              reason.length > 1000 ? '사유는 1000자까지예요.' : undefined
            }
          >
            <Textarea
              rows={3}
              value={reason}
              placeholder="매칭 테스트용 판매 가능 Coin 지급"
              disabled={outcomeUnknown}
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
          {wallet && amountValid ? (
            <ImpactSummary
              title="보정 후 잔액"
              items={[
                {
                  label: '판매 불가',
                  value: formatCoinAmount(nextNonSellable),
                },
                {
                  label: '판매 가능',
                  value: formatCoinAmount(nextSellable),
                },
              ]}
            />
          ) : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmOpen}
        title="Coin을 보정할까요?"
        description={`${formatCoinAmount(amount.trim())} Coin을 ${
          sellable ? '판매 가능' : '판매 불가'
        }로 지급해요.`}
        confirmLabel="보정"
        error={error}
        outcomes={[
          `${formatCoinAmount(amount.trim())} Coin이 지갑에 더해져요.`,
          '들어온 Coin·내역·잔액과 감사 로그가 함께 기록돼요.',
        ]}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          const key = idempotencyKeyFor(signature)
          try {
            await mutation.mutateAsync({ body, key })
          } catch (e) {
            if (isDefiniteRejection(e)) {
              idempotencyRef.current = null
            } else {
              setOutcomeUnknown(true)
            }
            setError(formatApiError(e))
            throw e
          }
          idempotencyRef.current = null
          setOutcomeUnknown(false)
          toast.success('Coin을 보정했어요.')
          await onCredited().catch(() => undefined)
          onClose()
        }}
      />
    </>
  )
}
