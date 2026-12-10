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
import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { formatApiError } from '@/shared/api/types'
import { toDateTimeInput } from '@/shared/lib/dateRange'
import { formatDateTime } from '@/shared/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

/** 수동 정산서 — 마지막 정산서 끝부터 입력한 시각까지 아직 안 묶인 수수료를 묶는다 */
export function CreateSettlementStatementDrawer({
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
  const [periodEnd, setPeriodEnd] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const midnight = new Date()
    midnight.setHours(0, 0, 0, 0)
    setPeriodEnd(toDateTimeInput(midnight))
    setConfirmOpen(false)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      partnerSettlementsApi.createStatement(
        partnerId,
        new Date(periodEnd).toISOString(),
      ),
  })

  const isFuture = periodEnd ? new Date(periodEnd).getTime() > Date.now() : false
  const canSubmit = periodEnd.length > 0 && !isFuture && !mutation.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="정산서 만들기"
        description="자동 생성을 기다리지 않고 지금 정산서를 만들어요."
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
              만들기
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <FormField
            label="기간 끝 (이 시각은 포함하지 않아요)"
            hint="마지막 정산서의 기간 끝부터 이 시각까지가 정산 기간이에요."
            error={isFuture ? '지금보다 늦은 시각은 고를 수 없어요.' : undefined}
          >
            <Input
              type="datetime-local"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
            />
          </FormField>
          <OutcomeNotice
            items={[
              '이 시각 전에 발생했고 아직 정산서에 없는 수수료를 모두 묶어요.',
              '기간 시작 전에 발생한 건(늦게 완료된 거래·무효로 풀린 건)은 이월로 따로 표시돼요.',
              '묶을 수수료가 없으면 만들지 않아요.',
            ]}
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
        title="정산서를 만들까요?"
        description={
          periodEnd
            ? `${formatDateTime(new Date(periodEnd).toISOString())} 전까지`
            : undefined
        }
        confirmLabel="만들기"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            const created = await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: partnerSettlementQueryKey(partnerId),
            })
            setConfirmOpen(false)
            onClose()
            toast.success(`정산서 ${created.statementNumber}를 만들었어요.`)
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
