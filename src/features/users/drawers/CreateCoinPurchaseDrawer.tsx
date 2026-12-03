import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  OutcomeNotice,
  useToast,
} from '@/design-system'
import { coinsApi } from '@/shared/api/coins'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount } from '@/shared/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

export function CreateCoinPurchaseDrawer({
  open,
  userId,
  userName,
  onClose,
}: {
  open: boolean
  userId: string
  userName: string
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setAmount('')
    setError('')
    setConfirmOpen(false)
  }, [open])

  const mutation = useMutation({
    mutationFn: () => coinsApi.createPurchase(userId, amount.trim()),
  })

  const amountValid = /^[1-9]\d*$/.test(amount.trim())

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="충전 요청"
        description={`${userName}의 입금을 확인하기 전, 대기 충전을 만들어요.`}
        size="md"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!amountValid}
              onClick={() => {
                setError('')
                setConfirmOpen(true)
              }}
            >
              요청 만들기
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice
            tone="warning"
            items={[
              '지금은 지갑에 들어가지 않아요.',
              '충전 화면에서 입금을 확인하면 판매 불가 Coin으로 지급돼요.',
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
      </AdminActionDrawer>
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
            await queryClient.invalidateQueries({
              queryKey: ['coin-purchases'],
            })
            await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
            toast.success('충전 요청을 만들었어요.')
            setConfirmOpen(false)
            onClose()
          } catch (caught) {
            setError(formatApiError(caught))
            throw caught
          }
        }}
      />
    </>
  )
}
