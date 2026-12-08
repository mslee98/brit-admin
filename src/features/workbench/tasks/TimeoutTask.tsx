import {
  ActionBar,
  Amount,
  Badge,
  Button,
  CompareList,
  DefinitionList,
  OutcomeNotice,
  RelativeTime,
  TaskPanel,
} from '@/design-system'
import {
  TradeActionDrawer,
  type TradeActionKind,
} from '@/features/p2p/drawers/TradeActionDrawer'
import {
  NextHint,
  TaskGone,
  TaskLink,
  TaskLoading,
  TaskSection,
} from '@/features/workbench/tasks/TaskStates'
import { useTaskAdvance } from '@/features/workbench/tasks/useTaskAdvance'
import { WORKBENCH_SLA_MINUTES } from '@/features/workbench/workbenchTypes'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { tradesApi } from '@/shared/api/trades'
import { formatApiError } from '@/shared/api/types'
import { canManageTradeExceptions } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'

type Props = {
  item: WorkQueueItem
  queueItems: WorkQueueItem[]
  onSelectNext: (item: WorkQueueItem) => void
  onClearSelection: () => void
}

/**
 * 입금 초과 1건: 구매자 입금 표시·금액·판매자 계좌를 보고
 * 늦은 입금(판매자 확인 대기로) / 미입금 확정(취소) / 분쟁 전환 중 하나로 끝낸다.
 */
export function TimeoutTask({
  item,
  queueItems,
  onSelectNext,
  onClearSelection,
}: Props) {
  const queryClient = useQueryClient()
  const canDecide = canManageTradeExceptions()
  const advance = useTaskAdvance({
    current: item,
    queueItems,
    onSelectNext,
    onClearSelection,
  })
  const [action, setAction] = useState<TradeActionKind | null>(null)
  const doneRef = useRef(false)
  /** 처리 후 다음 건을 여는 중 — '이미 처리됨'이 잠깐 보이지 않게 한다. */
  const [leaving, setLeaving] = useState(false)

  const query = useQuery({
    queryKey: ['trade', item.referenceId],
    queryFn: () => tradesApi.getDetail(item.referenceId),
  })
  /** 처리 직후 재조회로 상태가 바뀌어도 Drawer가 닫힐 때까지 유지한다. */
  const actingRef = useRef(query.data ?? null)

  if (query.isLoading || leaving) return <TaskLoading />
  if (query.isError || !query.data) {
    return (
      <TaskGone
        title="거래를 불러오지 못했어요"
        description={formatApiError(query.error)}
        onClearSelection={onClearSelection}
      />
    )
  }

  const trade = action && actingRef.current ? actingRef.current : query.data
  if (trade.status !== 'PAYMENT_TIMEOUT' && !action) {
    return (
      <TaskGone
        title="이미 처리된 거래예요"
        description="다른 관리자가 처리했거나 거래 상태가 바뀌었어요. 목록에서 다음 건을 골라 주세요."
        onClearSelection={onClearSelection}
      />
    )
  }

  const reported = trade.buyerReportedPaidAt
  const sla = WORKBENCH_SLA_MINUTES.timeout
  const bank = trade.sellerBankAccount

  function open(kind: TradeActionKind) {
    doneRef.current = false
    actingRef.current = query.data ?? null
    setAction(kind)
  }

  return (
    <>
      <TaskPanel
        eyebrow={`입금 초과 · ${trade.tradeNumber}`}
        title={`${trade.buyer.name} → ${trade.seller.name}`}
        meta={
          <>
            <Badge tone={reported ? 'warning' : 'neutral'}>
              {reported ? '구매자 입금 표시함' : '입금 표시 없음'}
            </Badge>
            <span className="text-sm text-text-tertiary">
              기한 지난 지{' '}
              <RelativeTime
                iso={trade.buyerPaymentDueAt}
                warnAfterMinutes={sla.warn}
                overAfterMinutes={sla.over}
              />
            </span>
          </>
        }
        highlight={
          <div className="flex items-baseline gap-2">
            <Amount value={trade.paymentAmount} unit="원" size="display" />
            <span className="text-sm text-text-tertiary">
              {formatCoinAmount(trade.coinAmount)} Coin
            </span>
          </div>
        }
        actions={
          <ActionBar
            leading={
              canDecide ? (
                <NextHint />
              ) : (
                <span>늦은 입금·미입금 확정은 리더만 할 수 있어요.</span>
              )
            }
          >
            <Button variant="ghost" size="lg" onClick={() => open('dispute')}>
              분쟁으로 넘기기
            </Button>
            {canDecide ? (
              <>
                <Button
                  variant="dangerWeak"
                  size="lg"
                  onClick={() => open('unpaid')}
                >
                  미입금 확정
                </Button>
                <Button
                  variant={reported ? 'primary' : 'secondary'}
                  size="lg"
                  onClick={() => open('late')}
                >
                  늦은 입금 확인
                </Button>
              </>
            ) : null}
          </ActionBar>
        }
      >
        <OutcomeNotice
          tone={reported ? 'warning' : 'neutral'}
          title="판단 기준"
          items={
            reported
              ? [
                  `구매자가 ${formatDateTime(reported)}에 입금 완료를 눌렀어요.`,
                  '판매자 계좌에 같은 금액이 들어왔으면 늦은 입금 확인, 없으면 미입금 확정이에요.',
                  '입금이 확인되지 않는데 구매자가 계속 입금했다고 하면 분쟁으로 넘겨요.',
                ]
              : [
                  '구매자가 입금 완료를 누르지 않았어요.',
                  '판매자 계좌에 입금이 없으면 미입금 확정으로 거래를 취소해요.',
                ]
          }
        />

        <TaskSection
          title="입금 대조"
          description="판매자 통장 내역과 맞춰 보세요. Brit에는 통장 입금 기록이 없어요."
        >
          <CompareList
            submittedLabel="거래"
            referenceLabel="확인할 곳"
            rows={[
              {
                label: '입금 금액',
                submitted: <Amount value={trade.paymentAmount} unit="원" />,
                reference: '판매자 통장 입금액',
                result: 'unknown',
              },
              {
                label: '받는 계좌',
                submitted: `${bank.bankName} ${bank.accountNumber}`,
                reference: `예금주 ${bank.holderName}`,
              },
              {
                label: '입금자',
                submitted: trade.buyer.name,
                reference: '통장 표시 이름',
                result: 'unknown',
              },
            ]}
          />
        </TaskSection>

        <TaskSection title="거래">
          <DefinitionList
            dense
            items={[
              { label: '구매자', value: `${trade.buyer.name} · ${trade.buyer.loginId}` },
              { label: '판매자', value: `${trade.seller.name} · ${trade.seller.loginId}` },
              { label: '매칭', value: formatDateTime(trade.createdAt) },
              { label: '입금 기한', value: formatDateTime(trade.buyerPaymentDueAt) },
            ]}
          />
          <div className="mt-2">
            <TaskLink to={`/trades/${trade.id}`}>거래 상세 보기</TaskLink>
          </div>
        </TaskSection>
      </TaskPanel>

      <TradeActionDrawer
        open={action !== null}
        kind={action}
        trade={trade}
        onDone={async () => {
          doneRef.current = true
          await queryClient.invalidateQueries({ queryKey: ['trade', trade.id] })
        }}
        onClose={() => {
          setAction(null)
          actingRef.current = null
          if (doneRef.current) {
            setLeaving(true)
            void advance()
          }
        }}
      />
    </>
  )
}
