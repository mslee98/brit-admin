import {
  ActionBar,
  Badge,
  Button,
  CompareList,
  ConfirmDialog,
  DefinitionList,
  OutcomeNotice,
  RelativeTime,
  TaskPanel,
  useToast,
  type CompareResult,
} from '@/design-system'
import { BankAccountChangeDrawer } from '@/features/users/drawers/BankAccountChangeDrawer'
import { bankChangeLabels } from '@/features/users/lib/bankCopy'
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
import { formatApiError } from '@/shared/api/types'
import { usersApi } from '@/shared/api/users'
import { formatAccountNumber, formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBankAccountSummary,
  BankAccountReviewListItem,
} from '@/shared/types/user'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'

/** 계좌 심사 대기는 작아서 한 번에 받아 찾는다 (BankChangesPage와 같은 창) */
const FETCH_SIZE = 100

type Props = {
  item: WorkQueueItem
  queueItems: WorkQueueItem[]
  onSelectNext: (item: WorkQueueItem) => void
  onClearSelection: () => void
}

function normalizeName(value: string): string {
  return value.replace(/\s+/g, '').toLowerCase()
}

/** 예금주 ↔ 회원 실명. 예금주를 모르면 판정하지 않는다. */
function compareHolder(
  holderName: string | null,
  userName: string,
): CompareResult {
  if (!holderName?.trim()) return 'unknown'
  return normalizeName(holderName) === normalizeName(userName)
    ? 'match'
    : 'mismatch'
}

function accountText(account: AdminBankAccountSummary | null): string {
  if (!account) return bankChangeLabels.noActive
  return `${account.bankName ?? account.bankCode} ${formatAccountNumber(account)}`
}

function toPendingSummary(
  row: BankAccountReviewListItem,
): AdminBankAccountSummary {
  return {
    id: row.bankAccountId,
    bankCode: row.bankCode,
    bankName: row.bankName,
    accountNumber: row.accountNumber,
    accountNumberMasked: row.accountNumberMasked,
    status: 'PENDING_APPROVAL',
    holderName: row.holderName,
    requestedAt: row.requestedAt,
    replacesBankAccountId: row.replacesBankAccountId,
  }
}

export function BankReviewTask({
  item,
  queueItems,
  onSelectNext,
  onClearSelection,
}: Props) {
  const toast = useToast()
  const advance = useTaskAdvance({
    current: item,
    queueItems,
    onSelectNext,
    onClearSelection,
  })
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [error, setError] = useState('')
  const rejectedRef = useRef(false)
  /** 처리 직후 재조회로 행이 사라져도 Drawer·Dialog가 닫힐 때까지 그린다. */
  const actingRowRef = useRef<BankAccountReviewListItem | null>(null)
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['bank-account-reviews', 1, FETCH_SIZE],
    queryFn: () => usersApi.listBankAccountReviews(1, FETCH_SIZE),
  })

  if (query.isLoading) return <TaskLoading />
  if (query.isError) {
    return (
      <TaskGone
        title="계좌 변경 신청을 불러오지 못했어요"
        description={formatApiError(query.error)}
        onClearSelection={onClearSelection}
      />
    )
  }

  const found = query.data?.items.find(
    (r) => r.bankAccountId === item.referenceId,
  )
  const row = found ?? actingRowRef.current
  if (!row) {
    return (
      <TaskGone
        title="이미 처리된 신청이에요"
        description="다른 관리자가 처리했거나 신청이 취소됐어요. 목록에서 다음 건을 골라 주세요."
        onClearSelection={onClearSelection}
      />
    )
  }

  const holderResult = compareHolder(row.holderName, row.name)
  const mismatch = holderResult !== 'match'
  const sla = WORKBENCH_SLA_MINUTES.bank

  return (
    <>
      <TaskPanel
        eyebrow="계좌 변경"
        title={row.name}
        meta={
          <>
            <Badge tone={mismatch ? 'danger' : 'success'}>
              {holderResult === 'match'
                ? '예금주 일치'
                : holderResult === 'mismatch'
                  ? '예금주 불일치'
                  : '예금주 확인 필요'}
            </Badge>
            <span className="text-sm text-text-tertiary">
              대기{' '}
              <RelativeTime
                iso={row.requestedAt}
                warnAfterMinutes={sla.warn}
                overAfterMinutes={sla.over}
              />
            </span>
          </>
        }
        actions={
          <ActionBar leading={<NextHint />}>
            <Button
              variant="dangerWeak"
              size="lg"
              onClick={() => {
                rejectedRef.current = false
                actingRowRef.current = row
                setRejectOpen(true)
              }}
            >
              {bankChangeLabels.rejectCta}
            </Button>
            <Button
              variant={mismatch ? 'secondary' : 'primary'}
              size="lg"
              onClick={() => {
                setError('')
                actingRowRef.current = row
                setApproveOpen(true)
              }}
            >
              {bankChangeLabels.approveCta}
            </Button>
          </ActionBar>
        }
      >
        {mismatch ? (
          <OutcomeNotice
            tone="danger"
            title="승인 전에 확인하세요"
            items={[
              holderResult === 'mismatch'
                ? `예금주(${row.holderName})가 회원 실명(${row.name})과 달라요.`
                : '신청 계좌의 예금주 정보가 없어요.',
              '본인 명의 계좌가 아니면 거절해요. 판매 대금이 다른 사람에게 갈 수 있어요.',
            ]}
          />
        ) : null}

        <TaskSection title="신청 내용 대조">
          <CompareList
            submittedLabel="신청"
            referenceLabel="기준"
            rows={[
              {
                label: '예금주',
                submitted: row.holderName ?? '—',
                reference: `회원 실명 ${row.name}`,
                result: holderResult,
              },
              {
                label: '계좌',
                submitted: `${row.bankName ?? row.bankCode} ${formatAccountNumber(row)}`,
                reference: `현재 ${accountText(row.activeBankAccount)}`,
              },
            ]}
          />
        </TaskSection>

        <TaskSection title="회원">
          <DefinitionList
            dense
            items={[
              { label: '아이디', value: row.loginId },
              { label: '닉네임', value: row.nickname ?? '—' },
              { label: '신청 시각', value: formatDateTime(row.requestedAt) },
            ]}
          />
          <div className="mt-2">
            <TaskLink to={`/users/${row.userId}?tab=accountReview`}>
              회원 상세 보기
            </TaskLink>
          </div>
        </TaskSection>
      </TaskPanel>

      <ConfirmDialog
        open={approveOpen}
        title={bankChangeLabels.approveConfirmTitle}
        description={`${row.name} · ${row.bankName ?? row.bankCode} ${formatAccountNumber(row)}`}
        confirmLabel={bankChangeLabels.approveCta}
        danger={mismatch}
        outcomes={[
          '신청 계좌가 출금 계좌로 바뀌어요.',
          row.activeBankAccount
            ? '지금 쓰던 계좌는 교체됨으로 바뀌어요.'
            : '등록된 계좌가 없어서 바로 사용 계좌가 돼요.',
          ...(mismatch ? ['예금주가 회원 실명과 같은지 확인되지 않았어요.'] : []),
        ]}
        error={error}
        onClose={() => {
          setApproveOpen(false)
          actingRowRef.current = null
        }}
        onConfirm={async () => {
          setError('')
          try {
            await usersApi.approveBankAccountChange(
              row.userId,
              row.bankAccountId,
            )
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
          toast.success(bankChangeLabels.approveSuccess)
          await advance()
          void queryClient.invalidateQueries({
            queryKey: ['bank-account-reviews'],
          })
          void queryClient.invalidateQueries({ queryKey: ['user', row.userId] })
        }}
      />

      <BankAccountChangeDrawer
        open={rejectOpen}
        mode="reject"
        userId={row.userId}
        pendingAccount={toPendingSummary(row)}
        activeAccount={row.activeBankAccount}
        onDone={async () => {
          rejectedRef.current = true
        }}
        onClose={() => {
          setRejectOpen(false)
          // 거절했으면 다음 건이 열릴 때까지 스냅샷을 유지한다.
          if (rejectedRef.current) void advance()
          else actingRowRef.current = null
        }}
      />
    </>
  )
}
