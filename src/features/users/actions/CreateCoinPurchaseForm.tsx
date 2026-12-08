import {
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  OutcomeNotice,
  useToast,
} from '@/design-system'
import type { ActionFormProps } from '@/shared/lib/actionFrame'
import { coinsApi } from '@/shared/api/coins'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount } from '@/shared/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Props = ActionFormProps & {
  userId: string
  userName: string
}

/** 충전 요청(대기 충전) 생성 폼 — 지갑에는 들어가지 않고, 워크벤치에서 입금 확인 후 지급된다 */
export function CreateCoinPurchaseForm({
  userId,
  userName,
  onClose,
  buttonSize = 'sm',
  children,
}: Props) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: () => coinsApi.createPurchase(userId, amount.trim()),
  })

  const amountValid = /^[1-9]\d*$/.test(amount.trim())

  const body = (
    <FormStack gap="4">
      <OutcomeNotice
        tone="warning"
        items={[
          '지금은 지갑에 들어가지 않아요.',
          '워크벤치 충전에서 입금을 확인하면 판매 불가 Coin으로 지급돼요.',
          '거래내역에는 브릿 충전으로 남아요.',
        ]}
      />
      <FormField
        label="충전 금액"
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
          placeholder="예: 100000"
          onChange={(event) =>
            setAmount(event.target.value.replace(/[^\d]/g, ''))
          }
        />
      </FormField>
    </FormStack>
  )

  const footer = (
    <Button
      size={buttonSize}
      disabled={!amountValid}
      onClick={() => {
        setError('')
        setConfirmOpen(true)
      }}
    >
      요청 만들기
    </Button>
  )

  const dialogs = (
    <ConfirmDialog
      open={confirmOpen}
      title="충전 요청을 만들까요?"
      description={`${userName} · ${formatCoinAmount(amount.trim())} Coin`}
      confirmLabel="요청 만들기"
      outcomes={['충전 대기 목록에 추가돼요. 지갑 잔액은 그대로예요.']}
      error={error}
      onClose={() => setConfirmOpen(false)}
      onConfirm={async () => {
        setError('')
        try {
          await mutation.mutateAsync()
        } catch (caught) {
          setError(formatApiError(caught))
          throw caught
        }
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['coin-purchases'] }),
          queryClient.invalidateQueries({ queryKey: ['ops-summary'] }),
          queryClient.invalidateQueries({ queryKey: ['work-queue'] }),
        ])
        toast.success('충전 요청을 만들었어요.')
        onClose()
      }}
    />
  )

  return children({ body, footer, dialogs, requestClose: onClose })
}
