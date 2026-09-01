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
  Textarea,
  useToast,
} from '@/design-system'
import { coinsApi } from '@/shared/api/coins'
import { formatApiError } from '@/shared/api/types'
import { canCreditSellableCoin } from '@/shared/auth/session'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { CoinWallet } from '@/shared/types/coin'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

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

  useEffect(() => {
    if (!open) return
    setAmount('')
    setSellable(false)
    setReason('')
    setError('')
    setConfirmOpen(false)
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      coinsApi.credit(
        userId,
        {
          amount: amount.trim(),
          sellable: sysAdmin ? sellable : false,
          reason: reason.trim(),
        },
        crypto.randomUUID(),
      ),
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

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="Coin 지급"
        description={`${userName}에게 Coin을 지급해요. 판매 가능 Coin은 시스템 관리자만 줄 수 있어요.`}
        size="md"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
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
              지급하기
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice
            items={[
              '지급은 원장에 ADMIN_CREDIT으로 남아요.',
              sellable
                ? '판매 가능 Coin은 판매 주문에 바로 쓸 수 있어요.'
                : '판매 불가 Coin은 사용만 가능하고 판매 주문에는 쓸 수 없어요.',
            ]}
          />
          <FormField
            label="지급 금액"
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
              onChange={(e) =>
                setAmount(e.target.value.replace(/[^\d]/g, ''))
              }
            />
          </FormField>
          <CheckboxField
            label="판매 가능 Coin으로 지급"
            checked={sysAdmin ? sellable : false}
            disabled={!sysAdmin}
            onChange={setSellable}
          />
          {!sysAdmin ? (
            <p className="text-caption text-text-tertiary">
              판매 가능 Coin은 시스템 관리자만 지급할 수 있어요.
            </p>
          ) : null}
          <FormField
            label="사유"
            hint="원장·감사 로그에 남아요."
            error={
              reason.length > 1000 ? '사유는 1000자까지예요.' : undefined
            }
          >
            <Textarea
              rows={3}
              value={reason}
              placeholder="매칭 테스트용 판매 가능 Coin 지급"
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
          {wallet && amountValid ? (
            <ImpactSummary
              title="지급 후 잔액"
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
        title="Coin을 지급할까요?"
        description={`${formatCoinAmount(amount.trim())} Coin을 ${
          sellable ? '판매 가능' : '판매 불가'
        }로 지급해요.`}
        confirmLabel="지급"
        error={error}
        outcomes={[
          `${formatCoinAmount(amount.trim())} Coin이 지갑에 더해져요.`,
          '원장과 Lot이 함께 생성돼요.',
        ]}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await mutation.mutateAsync()
            await onCredited()
            toast.success('Coin을 지급했어요.')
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
