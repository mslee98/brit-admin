import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  OutcomeNotice,
  Textarea,
  useToast,
} from '@/design-system'
import { formatSeconds, formatSplitRatio } from '@/features/p2p/lib/p2pCopy'
import { matchingPoliciesApi } from '@/shared/api/matching-policies'
import { formatApiError } from '@/shared/api/types'
import type { MatchingPolicy } from '@/shared/types/p2p'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function CreateMatchingPolicyDrawer({
  open,
  base,
  onClose,
  onCreated,
}: {
  open: boolean
  /** 입력 칸을 채울 버전 — 보통 활성 정책, 이전 버전으로 되돌릴 때는 그 버전 */
  base: MatchingPolicy
  onClose: () => void
  onCreated: (created: MatchingPolicy) => Promise<void>
}) {
  const toast = useToast()
  const [minSplitRatioBps, setMinSplitRatioBps] = useState(
    String(base.minSplitRatioBps),
  )
  const [buyerPaymentTimeoutSeconds, setBuyerPaymentTimeoutSeconds] = useState(
    String(base.buyerPaymentTimeoutSeconds),
  )
  const [
    sellerConfirmationTimeoutSeconds,
    setSellerConfirmationTimeoutSeconds,
  ] = useState(String(base.sellerConfirmationTimeoutSeconds))
  const [maxRematchCount, setMaxRematchCount] = useState(
    String(base.maxRematchCount),
  )
  const [effectiveFrom, setEffectiveFrom] = useState(
    toDatetimeLocal(new Date().toISOString()),
  )
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setMinSplitRatioBps(String(base.minSplitRatioBps))
    setBuyerPaymentTimeoutSeconds(String(base.buyerPaymentTimeoutSeconds))
    setSellerConfirmationTimeoutSeconds(
      String(base.sellerConfirmationTimeoutSeconds),
    )
    setMaxRematchCount(String(base.maxRematchCount))
    setEffectiveFrom(toDatetimeLocal(new Date().toISOString()))
    setReason('')
    setError('')
  }, [open, base])

  const mutation = useMutation({
    mutationFn: () =>
      matchingPoliciesApi.create({
        minSplitRatioBps: Number(minSplitRatioBps),
        buyerPaymentTimeoutSeconds: Number(buyerPaymentTimeoutSeconds),
        sellerConfirmationTimeoutSeconds: Number(
          sellerConfirmationTimeoutSeconds,
        ),
        maxRematchCount: Number(maxRematchCount),
        effectiveFrom: new Date(effectiveFrom).toISOString(),
        reason: reason.trim(),
      }),
  })

  const valid =
    Number(minSplitRatioBps) >= 1 &&
    Number(buyerPaymentTimeoutSeconds) >= 1 &&
    Number(sellerConfirmationTimeoutSeconds) >= 1 &&
    Number(maxRematchCount) >= 0 &&
    Boolean(effectiveFrom) &&
    reason.trim().length >= 5

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="새 매칭 정책 버전"
        description="기존 정책 행은 수정하지 않고 새 버전을 만들어요."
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
              onClick={() => setConfirmOpen(true)}
            >
              버전 만들기
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice
            items={[
              '현재 활성 정책은 비활성으로 바뀌어요.',
              '이미 생성된 주문·거래의 Timeout과 분할 비율은 그대로예요.',
            ]}
          />
          <FormField
            label="최소 분할 비율 (bps)"
            hint={`현재 ${formatSplitRatio(Number(minSplitRatioBps) || 0)}`}
          >
            <Input
              type="number"
              min={1}
              max={10000}
              value={minSplitRatioBps}
              onChange={(e) => setMinSplitRatioBps(e.target.value)}
            />
          </FormField>
          <FormField
            label="구매자 입금 제한 (초)"
            hint={formatSeconds(Number(buyerPaymentTimeoutSeconds) || 0)}
          >
            <Input
              type="number"
              min={1}
              value={buyerPaymentTimeoutSeconds}
              onChange={(e) => setBuyerPaymentTimeoutSeconds(e.target.value)}
            />
          </FormField>
          <FormField
            label="판매자 확인 제한 (초)"
            hint={formatSeconds(Number(sellerConfirmationTimeoutSeconds) || 0)}
          >
            <Input
              type="number"
              min={1}
              value={sellerConfirmationTimeoutSeconds}
              onChange={(e) =>
                setSellerConfirmationTimeoutSeconds(e.target.value)
              }
            />
          </FormField>
          <FormField label="최대 재매칭 횟수">
            <Input
              type="number"
              min={0}
              value={maxRematchCount}
              onChange={(e) => setMaxRematchCount(e.target.value)}
            />
          </FormField>
          <FormField label="적용 시작">
            <Input
              type="datetime-local"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
            />
          </FormField>
          <FormField label="변경 사유">
            <Textarea
              rows={3}
              value={reason}
              placeholder="정책을 바꾸는 이유를 적어 주세요."
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmOpen}
        title="새 정책 버전을 만들까요?"
        description="기존 주문·거래에는 소급되지 않아요."
        confirmLabel="만들기"
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            const created = await mutation.mutateAsync()
            await onCreated(created)
            toast.success('새 매칭 정책 버전을 만들었어요.')
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
}
