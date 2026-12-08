import { EmptyState } from '@/design-system'
import { RegistrationReviewDrawer } from '@/features/users/RegistrationReviewDrawer'
import { BankReviewTask } from '@/features/workbench/tasks/BankReviewTask'
import { PurchaseTask } from '@/features/workbench/tasks/PurchaseTask'
import { ReconTask } from '@/features/workbench/tasks/ReconTask'
import { TimeoutTask } from '@/features/workbench/tasks/TimeoutTask'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { usersApi } from '@/shared/api/users'
import { useQueryClient } from '@tanstack/react-query'

type Props = {
  item: WorkQueueItem
  onClearSelection: () => void
  onSelectNext: (item: WorkQueueItem) => void
  queueItems: WorkQueueItem[]
}

export function WorkItemActionPanel({
  item,
  onClearSelection,
  onSelectNext,
  queueItems,
}: Props) {
  // key: 다음 건으로 넘어가면 확인 체크·Drawer 상태를 새로 시작한다.
  switch (item.type) {
    case 'registration':
      return (
        <RegistrationWorkspace
          key={item.key}
          userId={item.referenceId}
          queueItems={queueItems}
          onClearSelection={onClearSelection}
          onSelectNext={onSelectNext}
        />
      )
    case 'bank':
      return (
        <BankReviewTask
          key={item.key}
          item={item}
          queueItems={queueItems}
          onSelectNext={onSelectNext}
          onClearSelection={onClearSelection}
        />
      )
    case 'timeout':
      return (
        <TimeoutTask
          key={item.key}
          item={item}
          queueItems={queueItems}
          onSelectNext={onSelectNext}
          onClearSelection={onClearSelection}
        />
      )
    case 'purchase':
      return (
        <PurchaseTask
          key={item.key}
          item={item}
          queueItems={queueItems}
          onSelectNext={onSelectNext}
          onClearSelection={onClearSelection}
        />
      )
    case 'recon':
      return (
        <ReconTask
          key={item.key}
          item={item}
          onClearSelection={onClearSelection}
        />
      )
    default:
      // 분쟁·상담은 WorkbenchPage가 대화형 화면으로 연다.
      return <WorkbenchSelectPrompt />
  }
}

function RegistrationWorkspace({
  userId,
  queueItems,
  onClearSelection,
  onSelectNext,
}: {
  userId: string
  queueItems: WorkQueueItem[]
  onClearSelection: () => void
  onSelectNext: (item: WorkQueueItem) => void
}) {
  const queryClient = useQueryClient()

  async function handleCompleted() {
    await queryClient.invalidateQueries({ queryKey: ['work-queue'] })
    await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
    await queryClient.invalidateQueries({ queryKey: ['approvals'] })

    try {
      const banks = await usersApi.listBankAccountReviews(1, 50)
      const bankForUser = banks.items.find((b) => b.userId === userId)
      if (bankForUser) {
        onSelectNext({
          key: `bank:${bankForUser.bankAccountId}`,
          type: 'bank',
          referenceId: bankForUser.bankAccountId,
          title: '은행계좌 변경 신청',
          subjectLabel: `${bankForUser.name} · ${bankForUser.bankName ?? bankForUser.bankCode}`,
          statusLabel: '검토 대기',
          createdAt: bankForUser.requestedAt,
          userId: bankForUser.userId,
          capabilities: {
            assignable: false,
            hasConversation: false,
            hasInspector: false,
          },
        })
        return
      }
    } catch {
      /* fall through */
    }

    const next = queueItems.find(
      (row) => !(row.type === 'registration' && row.referenceId === userId),
    )
    if (next) {
      onSelectNext(next)
      return
    }
    onClearSelection()
  }

  return (
    <div className="relative h-full min-h-0">
      <div className="border-b border-border px-4 py-3">
        <p className="text-sm text-text-tertiary">가입 심사</p>
        <p className="text-sm text-text-secondary">
          승인·반려는 검토 패널에서 진행해요. 가입과 계좌 심사는 별도예요.
        </p>
      </div>
      <RegistrationReviewDrawer
        userId={userId}
        open
        onClose={onClearSelection}
        onCompleted={() => {
          void handleCompleted()
        }}
      />
    </div>
  )
}

export function WorkbenchSelectPrompt() {
  return (
    <EmptyState
      title="업무를 선택하세요"
      description="왼쪽 목록에서 처리할 업무를 고르면 여기에 열려요. 자동으로 배정·승인하지 않아요."
    />
  )
}
