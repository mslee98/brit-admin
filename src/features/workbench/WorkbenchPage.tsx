import { confirmLeaveDraft } from '@/features/workbench/draftStorage'
import { DisputeConversationWorkspace } from '@/features/workbench/DisputeConversationWorkspace'
import { InquiryConversationWorkspace } from '@/features/workbench/InquiryConversationWorkspace'
import { pushRecent } from '@/features/workbench/recentStack'
import { UnifiedQueue } from '@/features/workbench/UnifiedQueue'
import {
  WorkItemActionPanel,
  WorkbenchSelectPrompt,
} from '@/features/workbench/WorkItemActionPanel'
import { WorkbenchLayout } from '@/features/workbench/WorkbenchLayout'
import { useWorkQueue } from '@/features/workbench/useWorkQueue'
import {
  WORKBENCH_FILTER_LABEL,
  WORKBENCH_FILTER_TYPES,
  isWorkbenchFilterType,
  isWorkbenchType,
  type WorkbenchFilterType,
} from '@/features/workbench/workbenchTypes'
import {
  workItemKey,
  type WorkQueueItem,
} from '@/features/workbench/workQueueTypes'
import { opsSummaryApi } from '@/shared/api/ops-summary'
import { cn } from '@/shared/lib/utils'
import type { AdminOpsSummary } from '@/shared/types/metrics'
import { useQuery } from '@tanstack/react-query'
import { useMemo, type ReactElement } from 'react'
import { useSearchParams } from 'react-router-dom'

function tabCount(
  type: WorkbenchFilterType,
  summary: AdminOpsSummary | undefined,
): number | null {
  if (!summary) return null
  switch (type) {
    case 'all':
      return (
        summary.openDisputes +
        summary.pendingRegistrations +
        summary.pendingBankAccountChanges +
        summary.pendingCoinPurchases +
        summary.timedOutTrades +
        summary.reconQueueCount
      )
    case 'dispute':
      return summary.openDisputes
    case 'inquiry':
      return null
    case 'registration':
      return summary.pendingRegistrations
    case 'bank':
      return summary.pendingBankAccountChanges
    case 'purchase':
      return summary.pendingCoinPurchases
    case 'timeout':
      return summary.timedOutTrades
    case 'recon':
      return summary.reconQueueCount
  }
}

export function WorkbenchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawType = searchParams.get('type')
  const filterType: WorkbenchFilterType = isWorkbenchFilterType(rawType)
    ? rawType
    : 'all'
  const selectedId = searchParams.get('id')
  const partnerIdParam = searchParams.get('partnerId')
  const userIdParam = searchParams.get('userId')

  const { data: summary } = useQuery({
    queryKey: ['ops-summary'],
    queryFn: () => opsSummaryApi.get(),
    refetchInterval: 30_000,
  })

  const queueQuery = useWorkQueue({
    type: filterType,
    scope:
      filterType === 'dispute' || filterType === 'inquiry' ? 'all' : undefined,
    page: 1,
  })
  const queueItems = queueQuery.data?.items ?? []

  const selectedItem: WorkQueueItem | null = useMemo(() => {
    if (!selectedId || !isWorkbenchType(filterType)) return null
    const fromQueue = queueItems.find(
      (row) => row.type === filterType && row.referenceId === selectedId,
    )
    if (fromQueue) return fromQueue
    const conversational =
      filterType === 'dispute' || filterType === 'inquiry'
    return {
      key: workItemKey(filterType, selectedId),
      type: filterType,
      referenceId: selectedId,
      title: WORKBENCH_FILTER_LABEL[filterType],
      subjectLabel: selectedId,
      statusLabel: '처리 중',
      createdAt: new Date().toISOString(),
      partnerId: partnerIdParam ?? undefined,
      userId: userIdParam ?? undefined,
      capabilities: {
        assignable: conversational,
        hasConversation: conversational,
        hasInspector: conversational,
      },
    }
  }, [selectedId, filterType, queueItems, partnerIdParam, userIdParam])

  function changeFilter(next: WorkbenchFilterType) {
    if (next === filterType) return
    if (
      (filterType === 'dispute' || filterType === 'inquiry') &&
      selectedId &&
      !confirmLeaveDraft(filterType, selectedId)
    ) {
      return
    }
    setSearchParams({ type: next }, { replace: true })
  }

  function selectItem(item: WorkQueueItem) {
    if (
      selectedId &&
      (filterType === 'dispute' || filterType === 'inquiry') &&
      !confirmLeaveDraft(filterType, selectedId)
    ) {
      return
    }

    pushRecent({
      type: item.type,
      id: item.referenceId,
      title: item.title,
    })

    const params: Record<string, string> = {
      type: item.type,
      id: item.referenceId,
    }
    if (item.partnerId) params.partnerId = item.partnerId
    if (item.userId) params.userId = item.userId
    setSearchParams(params)
  }

  function clearSelection() {
    setSearchParams({ type: filterType })
  }

  const selectedKey =
    selectedItem != null ? selectedItem.key : null

  const queue = (
    <UnifiedQueue
      filterType={filterType}
      selectedKey={selectedKey}
      onSelect={selectItem}
      onChangeFilterType={changeFilter}
    />
  )

  let body: ReactElement
  if (selectedItem?.type === 'dispute') {
    body = (
      <DisputeConversationWorkspace
        disputeId={selectedItem.referenceId}
        queue={queue}
      />
    )
  } else if (selectedItem?.type === 'inquiry') {
    body = (
      <InquiryConversationWorkspace
        conversationId={selectedItem.referenceId}
        queue={queue}
      />
    )
  } else if (selectedItem) {
    body = (
      <WorkbenchLayout
        queue={queue}
        main={
          <WorkItemActionPanel
            item={selectedItem}
            queueItems={queueItems}
            onClearSelection={clearSelection}
            onSelectNext={selectItem}
          />
        }
        showInspector={false}
        inspectorOpen={false}
        onInspectorClose={() => undefined}
      />
    )
  } else {
    body = (
      <WorkbenchLayout
        queue={queue}
        main={<WorkbenchSelectPrompt />}
        showInspector={false}
        inspectorOpen={false}
        onInspectorClose={() => undefined}
      />
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 border-b border-border bg-surface px-4 pt-3">
        <div>
          <h1 className="text-base font-semibold text-text">워크벤치</h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            처리할 업무를 한곳에서 고르고 이어서 조치해요.
          </p>
        </div>
        <nav className="mt-3 flex gap-1 overflow-x-auto" aria-label="업무 유형">
          {WORKBENCH_FILTER_TYPES.map((item) => {
            const count = tabCount(item, summary)
            return (
              <button
                key={item}
                type="button"
                onClick={() => changeFilter(item)}
                className={cn(
                  '-mb-px border-b-2 px-3 py-2 text-sm transition-colors',
                  filterType === item
                    ? 'border-text font-medium text-text'
                    : 'border-transparent text-text-secondary hover:text-text',
                )}
              >
                {WORKBENCH_FILTER_LABEL[item]}
                {count != null ? (
                  <span
                    className={cn(
                      'ml-1.5 tabular-nums',
                      count > 0 ? 'text-warning' : 'text-text-tertiary',
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>
      </header>
      <div className="min-h-0 flex-1">{body}</div>
    </div>
  )
}
