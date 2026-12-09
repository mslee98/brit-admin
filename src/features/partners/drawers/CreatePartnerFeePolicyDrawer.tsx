import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  OutcomeNotice,
  Select,
  Textarea,
  useToast,
} from '@/design-system'
import {
  formatFeeRateBps,
  partnerFeeTargetLabel,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import { toDateTimeInput } from '@/shared/lib/dateRange'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  FeeRoundingRule,
  FeeSettlementCycle,
  PartnerFeePolicy,
  PartnerFeeTarget,
} from '@/shared/types/partner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
  /** 비우면 계속 적용. 프로모션처럼 기간 한정이면 넣는다 — 지나면 이전 정책으로 자동 복귀 */
  const [effectiveTo, setEffectiveTo] = useState('')
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setFeeTarget('ALL')
    setFeeRateBps('70')
    setFixedFeeAmount('0')
    setRoundingRule('FLOOR')
    setSettlementCycle('WEEKLY')
    setEffectiveFrom(toDateTimeInput(new Date()))
    setEffectiveTo('')
    setReason('')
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
        effectiveTo: effectiveTo ? new Date(effectiveTo).toISOString() : null,
        reason: reason.trim(),
      }),
  })

  const policiesQuery = useQuery({
    queryKey: ['partner-fee-policies', partnerId],
    queryFn: () => partnersApi.listFeePolicies(partnerId),
    enabled: open,
  })
  const hidingPolicies = shadowingPolicies(
    policiesQuery.data ?? [],
    feeTarget,
    effectiveFrom,
    effectiveTo,
  )
  const uncoveredAfterEnd = effectiveTo
    ? targetsWithoutFallback(policiesQuery.data ?? [], feeTarget, effectiveTo)
    : []

  const rateOk =
    Number.isInteger(Number(feeRateBps)) &&
    Number(feeRateBps) >= 0 &&
    Number(feeRateBps) <= 10000
  const periodOk =
    !effectiveTo || (effectiveFrom.length > 0 && effectiveTo > effectiveFrom)
  /** 0%·고정 0원은 기간 한정 프로모션만 (D-16, 서버 PARTNER_FEE_POLICY_ZERO_RATE_REQUIRES_END) */
  const isZeroFee =
    rateOk && Number(feeRateBps) === 0 && (Number(fixedFeeAmount) || 0) === 0
  const zeroFeeOk = !isZeroFee || effectiveTo.length > 0
  const reasonOk = reason.trim().length >= 5
  const canSubmit =
    rateOk &&
    effectiveFrom.length > 0 &&
    periodOk &&
    zeroFeeOk &&
    reasonOk &&
    !mutation.isPending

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
          <FormField
            label={isZeroFee ? '적용 종료 (0%는 필수)' : '적용 종료 (선택)'}
            hint="비우면 계속 적용돼요. 프로모션처럼 기간 한정이면 넣어 주세요."
            error={
              !periodOk
                ? '종료는 시작보다 늦어야 해요.'
                : zeroFeeOk
                  ? undefined
                  : '수수료 0%는 종료 시각이 있는 기간 한정으로만 등록할 수 있어요.'
            }
          >
            <Input
              type="datetime-local"
              value={effectiveTo}
              min={effectiveFrom || undefined}
              onChange={(e) => setEffectiveTo(e.target.value)}
            />
          </FormField>
          {effectiveTo && periodOk && uncoveredAfterEnd.length > 0 ? (
            <OutcomeNotice
              tone="danger"
              title="끝난 뒤 적용할 정책이 없어요"
              items={[
                `${formatDateTime(new Date(effectiveTo).toISOString())} 이후 ${uncoveredAfterEnd
                  .map((t) => partnerFeeTargetLabel(t))
                  .join('·')}에 적용할 정책이 없어서 그 전환은 거절돼요.`,
                '계속 쓸 계약 정책(종료 없음)이 있는지 먼저 확인해 주세요.',
              ]}
            />
          ) : effectiveTo && periodOk ? (
            <OutcomeNotice
              items={[
                `${formatDateTime(new Date(effectiveTo).toISOString())}이 지나면 이 정책은 자동으로 끝나고, 그 전에 쓰던 정책이 다시 적용돼요.`,
                '이전 정책을 따로 바꿀 필요는 없어요.',
              ]}
            />
          ) : null}
          {hidingPolicies.length > 0 ? (
            <OutcomeNotice
              tone="warning"
              title="이 정책이 적용되지 않을 수 있어요"
              items={[
                `같은 기간에 ${hidingPolicies
                  .map((p) => partnerFeeTargetLabel(p.feeTarget))
                  .join('·')} 전용 정책이 있어요. 대상이 정확히 맞는 정책이 먼저 적용돼요.`,
                '해당 전환에 이 요율을 적용하려면 적용 대상을 같게 골라 주세요.',
              ]}
            />
          ) : null}
          <FormField
            label="사유"
            hint="감사 로그에 남아요. 예) 12월 충전 프로모션, 2027년 재계약"
            error={
              reason.length > 0 && !reasonOk
                ? '사유는 5자 이상 입력해 주세요.'
                : undefined
            }
          >
            <Textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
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
        description={`${partnerFeeTargetLabel(feeTarget)} · ${formatFeeRateBps(Number(feeRateBps) || 0)}${
          effectiveTo
            ? ` · ${formatDateTime(new Date(effectiveTo).toISOString())}까지`
            : ''
        }`}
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

/**
 * '전체' 대상으로 만들 때 같은 기간에 충전·환전 전용 활성 정책이 있으면
 * 서버는 대상이 정확히 맞는 정책을 먼저 고르므로 새 정책이 그 전환에는 적용되지 않는다.
 */
function shadowingPolicies(
  policies: PartnerFeePolicy[],
  target: PartnerFeeTarget,
  from: string,
  to: string,
): PartnerFeePolicy[] {
  if (target !== 'ALL' || !from) return []
  const start = new Date(from).getTime()
  const end = to ? new Date(to).getTime() : Number.POSITIVE_INFINITY
  return policies.filter((p) => {
    if (!p.isActive || p.feeTarget === 'ALL') return false
    const pStart = new Date(p.effectiveFrom).getTime()
    const pEnd = p.effectiveTo
      ? new Date(p.effectiveTo).getTime()
      : Number.POSITIVE_INFINITY
    return pStart < end && start < pEnd
  })
}

/**
 * 종료 시각 직후 충전·환전 각각에 적용될 다른 활성 정책이 있는지.
 * 없으면 서버가 `feePolicyMissing`으로 그 전환을 거절한다.
 */
function targetsWithoutFallback(
  policies: PartnerFeePolicy[],
  target: PartnerFeeTarget,
  to: string,
): Array<'CHARGE' | 'REDEEM'> {
  const at = new Date(to).getTime()
  const kinds: Array<'CHARGE' | 'REDEEM'> =
    target === 'ALL' ? ['CHARGE', 'REDEEM'] : [target]
  return kinds.filter(
    (kind) =>
      !policies.some(
        (p) =>
          p.isActive &&
          (p.feeTarget === kind || p.feeTarget === 'ALL') &&
          new Date(p.effectiveFrom).getTime() <= at &&
          (!p.effectiveTo || new Date(p.effectiveTo).getTime() > at),
      ),
  )
}
