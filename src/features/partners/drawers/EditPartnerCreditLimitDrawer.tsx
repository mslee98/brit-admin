import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  DataNotice,
  FormField,
  FormStack,
  Input,
  ReasonField,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import { PARTNER_REASON_CATEGORIES } from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { PartnerWallet } from '@/shared/types/partner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export function EditPartnerCreditLimitDrawer({
  open,
  partnerId,
  wallet,
  onClose,
}: {
  open: boolean
  partnerId: string
  wallet?: PartnerWallet
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [creditLimit, setCreditLimit] = useState('0')
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setCreditLimit(wallet?.creditLimit ?? '0')
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open, wallet?.creditLimit])

  const mutation = useMutation({
    mutationFn: () =>
      partnersApi.updateCreditLimit(partnerId, {
        creditLimit,
        reason: reason.detail.trim() || undefined,
      }),
  })

  const limitOk = /^(0|[1-9]\d*)$/.test(creditLimit)
  const canSubmit =
    limitOk && creditLimit !== wallet?.creditLimit && !mutation.isPending
  const available = BigInt(wallet?.availableBalance ?? '0')
  const nextRemaining = limitOk
    ? (available + BigInt(creditLimit)).toString()
    : null

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="마이너스 한도 변경"
        description="환전 후 업체 잔액이 -한도보다 낮아지면 바로 거절해요."
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => setConfirmOpen(true)}
            >
              저장
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <DataNotice>
            현재 잔액 {formatCoinAmount(wallet?.availableBalance ?? '0')} MS ·
            현재 한도 {formatCoinAmount(wallet?.creditLimit ?? '0')} MS
          </DataNotice>
          <FormField
            label="마이너스 한도 (MS)"
            hint={
              nextRemaining === null
                ? '0 이상의 정수로 입력해 주세요.'
                : `0이면 음수 잔액 불가 · 변경 후 남은 환전 가능액 ${formatCoinAmount(nextRemaining)} MS`
            }
          >
            <Input
              value={creditLimit}
              onChange={(e) =>
                setCreditLimit(e.target.value.replace(/[^\d]/g, ''))
              }
              inputMode="numeric"
            />
          </FormField>
          <ReasonField
            value={reason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setReason}
          />
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="마이너스 한도를 바꿀까요?"
        description={`${formatCoinAmount(wallet?.creditLimit ?? '0')} MS → ${formatCoinAmount(creditLimit || '0')} MS`}
        confirmLabel="저장"
        outcomes={['이후 환전부터 바로 적용돼요.', '이미 완료된 환전은 바뀌지 않아요.']}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: ['partner-wallet', partnerId],
            })
            toast.success('마이너스 한도를 저장했어요.')
            setConfirmOpen(false)
            onClose()
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
