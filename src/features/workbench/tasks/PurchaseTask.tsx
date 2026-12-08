import {
  ActionBar,
  Amount,
  Badge,
  Button,
  CheckboxField,
  CompareList,
  ConfirmDialog,
  DefinitionList,
  OutcomeNotice,
  RelativeTime,
  TaskPanel,
  useToast,
} from '@/design-system'
import {
  TaskGone,
  TaskLink,
  TaskLoading,
  TaskSection,
} from '@/features/workbench/tasks/TaskStates'
import { useTaskAdvance } from '@/features/workbench/tasks/useTaskAdvance'
import { WORKBENCH_SLA_MINUTES } from '@/features/workbench/workbenchTypes'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { coinsApi } from '@/shared/api/coins'
import { ApiError, formatApiError } from '@/shared/api/types'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Props = {
  item: WorkQueueItem
  queueItems: WorkQueueItem[]
  onSelectNext: (item: WorkQueueItem) => void
  onClearSelection: () => void
}

const HISTORY_SIZE = 10

/**
 * 충전 1건: 통장 입금을 확인한 뒤에만 지급한다.
 * 서버 complete는 멱등이 아니라 재호출이 409(이미 처리)다 — 그 경우 처리된 것으로 본다.
 */
export function PurchaseTask({
  item,
  queueItems,
  onSelectNext,
  onClearSelection,
}: Props) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const advance = useTaskAdvance({
    current: item,
    queueItems,
    onSelectNext,
    onClearSelection,
  })
  const [depositChecked, setDepositChecked] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')
  const userId = item.userId

  const purchasesQuery = useQuery({
    queryKey: ['coin-purchases', { userId, size: HISTORY_SIZE }],
    queryFn: () =>
      coinsApi.listPurchases({ userId, page: 1, size: HISTORY_SIZE }),
    enabled: Boolean(userId),
  })
  const walletQuery = useQuery({
    queryKey: ['user', userId, 'coins', 'wallet'],
    queryFn: () => coinsApi.getWallet(userId as string),
    enabled: Boolean(userId),
  })

  if (!userId) {
    return (
      <TaskGone
        title="충전 정보를 찾지 못했어요"
        description="목록에서 다시 골라 주세요."
        onClearSelection={onClearSelection}
      />
    )
  }
  if (purchasesQuery.isLoading) return <TaskLoading />

  const history = purchasesQuery.data?.items ?? []
  const purchase = history.find((row) => row.id === item.referenceId)
  const amount = purchase?.amount ?? item.amount ?? '0'
  const status = purchase?.status ?? 'PENDING'
  const sla = WORKBENCH_SLA_MINUTES.purchase
  const others = history.filter((row) => row.id !== item.referenceId)
  const otherPending = others.filter((row) => row.status === 'PENDING').length
  const name = purchase?.name ?? item.subjectLabel

  if (status !== 'PENDING') {
    return (
      <TaskGone
        title="이미 처리된 충전이에요"
        description="다른 관리자가 처리했어요. 목록에서 다음 건을 골라 주세요."
        onClearSelection={onClearSelection}
      />
    )
  }

  async function finish(message: string) {
    toast.success(message)
    await advance()
    void queryClient.invalidateQueries({ queryKey: ['coin-purchases'] })
    void queryClient.invalidateQueries({ queryKey: ['user', userId, 'coins'] })
  }

  return (
    <>
      <TaskPanel
        eyebrow="충전"
        title={name}
        meta={
          <>
            <Badge tone="warning">입금 확인 필요</Badge>
            <span className="text-sm text-text-tertiary">
              대기{' '}
              <RelativeTime
                iso={purchase?.createdAt ?? item.createdAt}
                warnAfterMinutes={sla.warn}
                overAfterMinutes={sla.over}
              />
            </span>
          </>
        }
        highlight={<Amount value={amount} unit="Coin" size="display" />}
        actions={
          <ActionBar leading={<span>취소는 아직 지원하지 않아요.</span>}>
            <Button
              variant="weak"
              size="lg"
              disabled={!depositChecked}
              onClick={() => {
                setError('')
                setConfirmOpen(true)
              }}
            >
              입금 확인하고 지급
            </Button>
          </ActionBar>
        }
      >
        {otherPending > 0 ? (
          <OutcomeNotice
            tone="warning"
            title="같은 회원의 다른 대기 충전"
            items={[
              `이 회원에게 대기 중인 충전이 ${otherPending}건 더 있어요.`,
              '입금 1건으로 두 번 지급하지 않도록 금액·시각을 맞춰 보세요.',
            ]}
          />
        ) : null}

        <TaskSection
          title="입금 대조"
          description="Brit에는 통장 입금 기록이 아직 없어요. 회사 통장 내역과 직접 맞춰 보세요."
        >
          <CompareList
            submittedLabel="충전 요청"
            referenceLabel="확인할 곳"
            rows={[
              {
                label: '금액',
                submitted: <Amount value={amount} unit="Coin" />,
                reference: '통장 입금액',
                result: 'unknown',
              },
              {
                label: '입금자',
                submitted: name,
                reference: '통장 표시 이름',
                result: 'unknown',
              },
              {
                label: '요청 시각',
                submitted: formatDateTime(purchase?.createdAt ?? item.createdAt),
                reference: '입금 시각',
              },
            ]}
          />
          <div className="mt-4">
            <CheckboxField
              label="통장에서 이 충전의 입금을 확인했어요"
              checked={depositChecked}
              onChange={setDepositChecked}
            />
          </div>
        </TaskSection>

        <TaskSection title="회원 Coin">
          <DefinitionList
            dense
            items={[
              {
                label: '판매 불가',
                value: walletQuery.data
                  ? `${formatCoinAmount(walletQuery.data.nonSellableBalance)} Coin`
                  : '—',
              },
              {
                label: '판매 가능',
                value: walletQuery.data
                  ? `${formatCoinAmount(walletQuery.data.sellableBalance)} Coin`
                  : '—',
              },
              {
                label: '최근 충전',
                value:
                  others.length > 0
                    ? `${others.length}건 (마지막 ${formatDateTime(others[0].createdAt)})`
                    : '없음',
              },
            ]}
          />
          <div className="mt-2">
            <TaskLink to={`/users/${userId}?tab=coin`}>회원 Coin 보기</TaskLink>
          </div>
        </TaskSection>
      </TaskPanel>

      <ConfirmDialog
        open={confirmOpen}
        title="입금을 확인하고 지급할까요?"
        description={`${name}에게 ${formatCoinAmount(amount)} Coin을 지급해요.`}
        confirmLabel="지급"
        danger
        outcomes={[
          '판매 불가 Coin으로 지갑에 바로 들어가요.',
          '지급하면 되돌릴 수 없어요. 차감은 아직 지원하지 않아요.',
          '거래내역에는 브릿 충전으로 남아요.',
        ]}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await coinsApi.completePurchase(item.referenceId)
          } catch (e) {
            if (
              e instanceof ApiError &&
              e.code === 'COIN_TRANSACTION_ALREADY_PROCESSED'
            ) {
              // 이미 지급된 건 — 다시 지급하지 않고 다음 건으로 넘어간다.
              await finish('이미 지급된 충전이에요.')
              return
            }
            setError(formatApiError(e))
            throw e
          }
          await finish('충전을 완료했어요.')
        }}
      />
    </>
  )
}
