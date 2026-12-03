import { EmptyState } from '@/design-system'
import { RegistrationReviewDrawer } from '@/features/users/RegistrationReviewDrawer'
import {
  WORKBENCH_TYPE_LABEL,
  workbenchPath,
} from '@/features/workbench/workbenchTypes'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { usersApi } from '@/shared/api/users'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'

type Props = {
  item: WorkQueueItem
  onClearSelection: () => void
  onSelectNext: (item: WorkQueueItem) => void
  queueItems: WorkQueueItem[]
}

function existingPageHref(item: WorkQueueItem, returnPath: string): string {
  const ret = encodeURIComponent(returnPath)
  switch (item.type) {
    case 'bank': {
      const userId = item.userId
      if (userId) {
        return `/users/${userId}?tab=accountReview&return=${ret}`
      }
      return `/users/bank-changes?return=${ret}`
    }
    case 'purchase':
      return `/coin-purchases?return=${ret}`
    case 'timeout':
      return `/trades/${item.referenceId}?return=${ret}`
    case 'recon':
      if (item.partnerId) {
        return `/partners/${item.partnerId}/exchanges/${item.referenceId}/recon?return=${ret}`
      }
      return `/partners/reconciliations?return=${ret}`
    default:
      return workbenchPath(item.type, item.referenceId)
  }
}

export function WorkItemActionPanel({
  item,
  onClearSelection,
  onSelectNext,
  queueItems,
}: Props) {
  const location = useLocation()
  const returnPath = `${location.pathname}${location.search}`

  if (item.type === 'registration') {
    return (
      <RegistrationWorkspace
        userId={item.referenceId}
        queueItems={queueItems}
        onClearSelection={onClearSelection}
        onSelectNext={onSelectNext}
      />
    )
  }

  const href = existingPageHref(item, returnPath)

  return (
    <div className="flex h-full flex-col p-6">
      <p className="text-sm text-text-tertiary">
        {WORKBENCH_TYPE_LABEL[item.type]}
      </p>
      <h2 className="mt-1 text-lg font-semibold text-text">{item.title}</h2>
      <p className="mt-1 text-sm text-text-secondary">{item.subjectLabel}</p>
      <p className="mt-2 text-sm text-text-secondary">{item.statusLabel}</p>
      <p className="mt-6 max-w-md text-sm text-text-tertiary">
        이 유형의 상세 조치는 Phase 2b에서 워크벤치에 붙일 예정이에요. 지금은
        기존 관리 화면에서 이어서 처리하세요.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={href}
          className="inline-flex h-9 items-center rounded-ds-sm bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-hover"
        >
          기존 화면에서 처리
        </Link>
        <button
          type="button"
          onClick={onClearSelection}
          className="inline-flex h-9 items-center rounded-ds-sm border border-border bg-surface px-3.5 text-sm font-medium text-text hover:bg-bg"
        >
          선택 해제
        </button>
      </div>
    </div>
  )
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
