import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  Select,
  useToast,
} from '@/design-system'
import {
  formatFeeRateBps,
  partnerFeeTargetLabel,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type {
  FeeRoundingRule,
  FeeSettlementCycle,
  PartnerFeeTarget,
} from '@/shared/types/partner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

export function CreatePartnerFeePolicyDrawer({
  open,
  partnerId,
  onClose,
}: {
  open: boolean
  partnerId: string
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [feeTarget, setFeeTarget] = useState<PartnerFeeTarget>('ALL')
  const [feeRateBps, setFeeRateBps] = useState('70')
  const [fixedFeeAmount, setFixedFeeAmount] = useState('0')
  const [roundingRule, setRoundingRule] = useState<FeeRoundingRule>('FLOOR')
  const [settlementCycle, setSettlementCycle] =
    useState<FeeSettlementCycle>('WEEKLY')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setFeeTarget('ALL')
    setFeeRateBps('70')
    setFixedFeeAmount('0')
    setRoundingRule('FLOOR')
    setSettlementCycle('WEEKLY')
    setEffectiveFrom(new Date().toISOString().slice(0, 16))
    setConfirmOpen(false)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      partnersApi.createFeePolicy(partnerId, {
        feeTarget,
        feeRateBps: Number(feeRateBps),
        fixedFeeAmount: Number(fixedFeeAmount) || 0,
        roundingRule,
        settlementCycle,
        effectiveFrom: new Date(effectiveFrom).toISOString(),
      }),
  })

  const rateOk =
    Number.isInteger(Number(feeRateBps)) &&
    Number(feeRateBps) >= 0 &&
    Number(feeRateBps) <= 10000
  const canSubmit =
    rateOk && effectiveFrom.length > 0 && !mutation.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="수수료 정책 등록"
        description="요율은 %로 보여요. 입력은 내부 단위로 70이면 0.7%예요."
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
              등록
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <FormField label="적용 대상">
            <Select
              value={feeTarget}
              onChange={(e) =>
                setFeeTarget(e.target.value as PartnerFeeTarget)
              }
            >
              <option value="ALL">충전·환전 모두</option>
              <option value="CHARGE">충전만</option>
              <option value="REDEEM">환전만</option>
            </Select>
          </FormField>
          <FormField
            label="수수료율"
            hint={`70 입력 → ${formatFeeRateBps(70)}`}
          >
            <Input
              value={feeRateBps}
              onChange={(e) => setFeeRateBps(e.target.value)}
              inputMode="numeric"
            />
          </FormField>
          <FormField label="고정 수수료 (MS)">
            <Input
              value={fixedFeeAmount}
              onChange={(e) => setFixedFeeAmount(e.target.value)}
              inputMode="numeric"
            />
          </FormField>
          <FormField label="반올림">
            <Select
              value={roundingRule}
              onChange={(e) =>
                setRoundingRule(e.target.value as FeeRoundingRule)
              }
            >
              <option value="FLOOR">버림</option>
              <option value="ROUND">반올림</option>
              <option value="CEIL">올림</option>
            </Select>
          </FormField>
          <FormField label="정산 주기">
            <Select
              value={settlementCycle}
              onChange={(e) =>
                setSettlementCycle(e.target.value as FeeSettlementCycle)
              }
            >
              <option value="DAILY">일간</option>
              <option value="WEEKLY">주간</option>
              <option value="MONTHLY">월간</option>
            </Select>
          </FormField>
          <FormField label="적용 시작">
            <Input
              type="datetime-local"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
            />
          </FormField>
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="수수료 정책을 등록할까요?"
        description={`${partnerFeeTargetLabel(feeTarget)} · ${formatFeeRateBps(Number(feeRateBps) || 0)}`}
        confirmLabel="등록"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: ['partner-fee-policies', partnerId],
            })
            await queryClient.invalidateQueries({
              queryKey: ['partner-dashboard', partnerId],
            })
            setConfirmOpen(false)
            onClose()
            toast.success('수수료 정책을 등록했어요.')
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
