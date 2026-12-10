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
  SETTLEMENT_CYCLES,
  describeSettlementPolicy,
  settlementCycleName,
  weekdayLabel,
} from '@/features/partners/lib/settlementCopy'
import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { formatApiError } from '@/shared/api/types'
import type {
  PartnerSettlementCycle,
  PartnerSettlementPolicy,
} from '@/shared/types/partnerSettlement'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const intIn = (value: string, min: number, max: number) => {
  const n = Number(value)
  return value.trim() !== '' && Number.isInteger(n) && n >= min && n <= max
}

export function ChangeSettlementPolicyDrawer({
  open,
  partnerId,
  current,
  onClose,
}: {
  open: boolean
  partnerId: string
  current: PartnerSettlementPolicy | undefined
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [cycle, setCycle] = useState<PartnerSettlementCycle>('DAILY')
  const [weekday, setWeekday] = useState('1')
  const [monthDay, setMonthDay] = useState('1')
  const [intervalDays, setIntervalDays] = useState('10')
  const [anchorDate, setAnchorDate] = useState('')
  const [cutoffHour, setCutoffHour] = useState('0')
  const [paymentDueDays, setPaymentDueDays] = useState('3')
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setCycle(current?.cycle ?? 'DAILY')
    setWeekday(String(current?.weekday ?? 1))
    setMonthDay(String(current?.monthDay ?? 1))
    setIntervalDays(String(current?.intervalDays ?? 10))
    setAnchorDate(current?.anchorDate ?? '')
    setCutoffHour(String(current?.cutoffHour ?? 0))
    setPaymentDueDays(String(current?.paymentDueDays ?? 3))
    setReason('')
    setConfirmOpen(false)
    setError('')
  }, [open, current])

  const body = {
    cycle,
    weekday: cycle === 'WEEKLY' ? Number(weekday) : null,
    monthDay: cycle === 'MONTHLY' ? Number(monthDay) : null,
    intervalDays: cycle === 'EVERY_N_DAYS' ? Number(intervalDays) : null,
    anchorDate: cycle === 'EVERY_N_DAYS' ? anchorDate : null,
    cutoffHour: Number(cutoffHour),
    paymentDueDays: Number(paymentDueDays),
    reason: reason.trim(),
  }

  const mutation = useMutation({
    mutationFn: () => partnerSettlementsApi.changePolicy(partnerId, body),
  })

  const cycleFieldsOk =
    (cycle !== 'MONTHLY' || intIn(monthDay, 1, 28)) &&
    (cycle !== 'EVERY_N_DAYS' ||
      (intIn(intervalDays, 2, 90) && anchorDate.length > 0))
  const reasonOk = reason.trim().length >= 5
  const canSubmit =
    cycleFieldsOk &&
    intIn(cutoffHour, 0, 23) &&
    intIn(paymentDueDays, 0, 60) &&
    reasonOk &&
    !mutation.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="정산 정책 변경"
        description="이미 만든 정산서는 만들 때의 정책을 그대로 써요. 바꾼 정책은 다음 정산서부터 적용돼요."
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
              변경
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <FormField label="정산 주기">
            <Select
              value={cycle}
              onChange={(e) =>
                setCycle(e.target.value as PartnerSettlementCycle)
              }
            >
              {SETTLEMENT_CYCLES.map((value) => (
                <option key={value} value={value}>
                  {settlementCycleName(value)}
                </option>
              ))}
            </Select>
          </FormField>
          {cycle === 'WEEKLY' ? (
            <FormField label="정산 요일" hint="이 요일 기준 시간에 지난 7일을 닫아요.">
              <Select value={weekday} onChange={(e) => setWeekday(e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <option key={day} value={day}>
                    {weekdayLabel(day)}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : null}
          {cycle === 'MONTHLY' ? (
            <FormField
              label="정산일 (1~28)"
              hint="달마다 이 날 기준 시간에 지난 한 달을 닫아요."
              error={
                monthDay && !intIn(monthDay, 1, 28)
                  ? '1~28 사이로 넣어 주세요.'
                  : undefined
              }
            >
              <Input
                value={monthDay}
                inputMode="numeric"
                onChange={(e) => setMonthDay(e.target.value)}
              />
            </FormField>
          ) : null}
          {cycle === 'EVERY_N_DAYS' ? (
            <>
              <FormField
                label="간격 (2~90일)"
                error={
                  intervalDays && !intIn(intervalDays, 2, 90)
                    ? '2~90 사이로 넣어 주세요.'
                    : undefined
                }
              >
                <Input
                  value={intervalDays}
                  inputMode="numeric"
                  onChange={(e) => setIntervalDays(e.target.value)}
                />
              </FormField>
              <FormField label="첫 구간 시작일" hint="이 날부터 간격마다 기간을 나눠요.">
                <Input
                  type="date"
                  value={anchorDate}
                  onChange={(e) => setAnchorDate(e.target.value)}
                />
              </FormField>
            </>
          ) : null}
          {cycle !== 'MANUAL' ? (
            <FormField
              label="기준 시간 (0~23시, 한국 시간)"
              hint="0이면 자정에 기간을 닫아요."
              error={
                cutoffHour && !intIn(cutoffHour, 0, 23)
                  ? '0~23 사이로 넣어 주세요.'
                  : undefined
              }
            >
              <Input
                value={cutoffHour}
                inputMode="numeric"
                onChange={(e) => setCutoffHour(e.target.value)}
              />
            </FormField>
          ) : null}
          <FormField
            label="입금 기한 (기간 끝 + 일수, 0~60)"
            error={
              paymentDueDays && !intIn(paymentDueDays, 0, 60)
                ? '0~60 사이로 넣어 주세요.'
                : undefined
            }
          >
            <Input
              value={paymentDueDays}
              inputMode="numeric"
              onChange={(e) => setPaymentDueDays(e.target.value)}
            />
          </FormField>
          {cycle === 'MANUAL' ? (
            <OutcomeNotice
              tone="warning"
              items={[
                '자동 정산서 생성이 멈춰요. 정산서는 「정산서 만들기」로 직접 만들어야 해요.',
              ]}
            />
          ) : null}
          <FormField
            label="사유"
            hint="감사 로그와 정산 이력에 남아요."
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
        title="정산 정책을 바꿀까요?"
        description={describeSettlementPolicy(body)}
        outcomes={[
          '다음 정산서부터 새 주기·기한으로 만들어져요.',
          '이미 만든 정산서의 기간·기한은 바뀌지 않아요.',
          '「확인 필요」 표시가 있었다면 사라져요.',
        ]}
        confirmLabel="변경"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: partnerSettlementQueryKey(partnerId),
            })
            setConfirmOpen(false)
            onClose()
            toast.success('정산 정책을 바꿨어요.')
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
