import {
  Badge,
  EmptyState,
  FilterBar,
  Input,
  RelativeTime,
  Select,
  useToast,
} from '@/design-system'
import { DisputeWorkbenchPane } from '@/features/inbox/DisputeWorkbenchPane'
import {
  loadDisputeUnread,
  saveDisputeUnread,
} from '@/features/inbox/disputeUnread'
import { InspectorSlot } from '@/features/inbox/InspectorSlot'
import {
  DEFAULT_CONTEXT_TAB,
  DEFAULT_INSPECTOR_VIEW,
  type ContextTabId,
  type InspectorView,
} from '@/features/inbox/inspectorView'
import {
  disputeQueueSubtitle,
  disputeReasonLabel,
  disputeReasonOptions,
  disputeStatusLabel,
  disputeStatusTone,
} from '@/features/inbox/disputeCopy'
import { confirmLeaveDraft } from '@/features/workbench/draftStorage'
import { NextActionPanel } from '@/features/workbench/NextActionPanel'
import { pushRecent } from '@/features/workbench/recentStack'
import {
  WorkbenchLayout,
  useWorkbenchXl,
} from '@/features/workbench/WorkbenchLayout'
import { disputesApi } from '@/shared/api/disputes'
import { getSessionUser } from '@/shared/auth/session'
import { cn, formatCoinAmount } from '@/shared/lib/utils'
import {
  DISPUTE_WS_EVENTS,
  getAdminDisputeSocket,
  type DisputeMessageCreatedPayload,
  type DisputeQueueEventPayload,
} from '@/shared/realtime/disputeSocket'
import type { DisputeSearchParams } from '@/shared/types/disputes'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox as InboxIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

const SLA_UNASSIGNED_MINUTES = 15
const SLA_ASSIGNED_MINUTES = 30

/** 담당 범위 — 긴급과 별축 */
type ScopeFilter = 'mine' | 'unassigned' | 'all'

type Props = {
  selectedId: string | null
}

/** Inspector 상태는 여기만. Chat/Workbench는 inspector view와 분리해서 remount하지 않는다. */
export function DisputeWorkspace({ selectedId }: Props) {
  const [, setSearchParams] = useSearchParams()
  const sessionUser = getSessionUser()
  const queryClient = useQueryClient()

  const toast = useToast()
  const [scope, setScope] = useState<ScopeFilter>('unassigned')
  const [urgentOnly, setUrgentOnly] = useState(false)
  const [reasonCode, setReasonCode] = useState('')
  const [q, setQ] = useState('')
  const [unreadById, setUnreadById] = useState<Record<string, number>>(() =>
    loadDisputeUnread(sessionUser?.id ?? null),
  )
  const [inspectorView, setInspectorView] = useState<InspectorView>(
    DEFAULT_INSPECTOR_VIEW,
  )
  const [sheetOpen, setSheetOpen] = useState(false)
  const [resolvePickerOpen, setResolvePickerOpen] = useState(false)
  const lastContextTab = useRef<ContextTabId>(DEFAULT_CONTEXT_TAB)
  const isXl = useWorkbenchXl()

  const searchParamsForApi: DisputeSearchParams = {
    assignee:
      scope === 'unassigned'
        ? 'unassigned'
        : scope === 'mine'
          ? 'me'
          : undefined,
    priority: urgentOnly ? 'HIGH' : undefined,
    reasonCode: reasonCode || undefined,
    keyword: q.trim() || undefined,
    size: 100,
  }

  const { data, isLoading } = useQuery({
    queryKey: ['disputes', searchParamsForApi],
    queryFn: () => disputesApi.search(searchParamsForApi),
  })

  const { data: unassignedPage } = useQuery({
    queryKey: ['disputes', 'unassigned-count'],
    queryFn: () => disputesApi.search({ assignee: 'unassigned', size: 1 }),
  })
  const unassignedCount = unassignedPage?.pagination.totalItems ?? 0

  useEffect(() => {
    const socket = getAdminDisputeSocket()
    const invalidateQueue = () => {
      void queryClient.invalidateQueries({ queryKey: ['disputes'] })
    }
    const onResolved = () => {
      invalidateQueue()
      if (selectedId) {
        void queryClient.invalidateQueries({ queryKey: ['dispute', selectedId] })
        void queryClient.invalidateQueries({
          queryKey: ['dispute-messages', selectedId],
        })
      }
    }
    const onOpened = (payload: DisputeQueueEventPayload) => {
      invalidateQueue()
      if (payload.disputeId !== selectedId) {
        toast.info('새 분쟁이 접수됐어요')
      }
    }
    const onMessage = (payload: DisputeMessageCreatedPayload) => {
      if (payload.message.isInternal) return
      if (payload.disputeId === selectedId) return
      setUnreadById((prev) => ({
        ...prev,
        [payload.disputeId]: (prev[payload.disputeId] ?? 0) + 1,
      }))
    }

    socket.on(DISPUTE_WS_EVENTS.OPENED, onOpened)
    socket.on(DISPUTE_WS_EVENTS.UPDATED, invalidateQueue)
    socket.on(DISPUTE_WS_EVENTS.RESOLVED, onResolved)
    socket.on(DISPUTE_WS_EVENTS.MESSAGE_CREATED, onMessage)
    if (!socket.connected) socket.connect()

    return () => {
      socket.off(DISPUTE_WS_EVENTS.OPENED, onOpened)
      socket.off(DISPUTE_WS_EVENTS.UPDATED, invalidateQueue)
      socket.off(DISPUTE_WS_EVENTS.RESOLVED, onResolved)
      socket.off(DISPUTE_WS_EVENTS.MESSAGE_CREATED, onMessage)
    }
  }, [queryClient, selectedId, toast])

  useEffect(() => {
    saveDisputeUnread(sessionUser?.id ?? null, unreadById)
  }, [sessionUser?.id, unreadById])

  const items = useMemo(() => {
    const rows = data?.items ?? []
    return [...rows].sort((a, b) => {
      if (scope === 'all') {
        const aUn = a.status === 'OPEN_UNASSIGNED' ? 0 : 1
        const bUn = b.status === 'OPEN_UNASSIGNED' ? 0 : 1
        if (aUn !== bUn) return aUn - bUn
      }
      return new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime()
    })
  }, [data?.items, scope])
  const firstId = items[0]?.id
  const firstTitle = items[0]
    ? disputeReasonLabel(items[0].reasonCode)
    : undefined

  useEffect(() => {
    if (!selectedId && firstId) {
      setSearchParams({ type: 'dispute', id: firstId }, { replace: true })
      if (firstTitle) {
        pushRecent({ type: 'dispute', id: firstId, title: firstTitle })
      }
    }
  }, [firstId, firstTitle, selectedId, setSearchParams])

  useEffect(() => {
    setInspectorView(DEFAULT_INSPECTOR_VIEW)
    lastContextTab.current = DEFAULT_CONTEXT_TAB
    setSheetOpen(false)
    setResolvePickerOpen(false)
    if (selectedId) {
      setUnreadById((prev) => {
        if (!prev[selectedId]) return prev
        const next = { ...prev }
        delete next[selectedId]
        return next
      })
    }
  }, [selectedId])

  function selectDispute(id: string, title: string) {
    if (selectedId === id) return
    if (!confirmLeaveDraft('dispute', selectedId)) return
    pushRecent({ type: 'dispute', id, title })
    setSearchParams({ type: 'dispute', id })
  }

  function openInspector(next: InspectorView) {
    if (next.kind === 'context') {
      lastContextTab.current = next.tab
    }
    setInspectorView(next)
    if (!isXl) setSheetOpen(true)
  }

  function backToContext() {
    setInspectorView({ kind: 'context', tab: lastContextTab.current })
  }

  const inspector = selectedId ? (
    <InspectorSlot
      disputeId={selectedId}
      view={inspectorView}
      onViewChange={openInspector}
      onBack={backToContext}
      onResolve={() => setResolvePickerOpen(true)}
    />
  ) : null

  const queuePanel = (
    <>
      <FilterBar>
        <Input
          placeholder="분쟁·거래 번호"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-0 flex-1"
        />
        <Select
          value={reasonCode}
          onChange={(e) => setReasonCode(e.target.value)}
        >
          {disputeReasonOptions.map((item) => (
            <option key={item.value || 'all'} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </FilterBar>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <div
          className="inline-flex rounded-ds-sm border border-border p-0.5"
          role="group"
          aria-label="담당 범위"
        >
          {(
            [
              {
                id: 'unassigned' as const,
                label:
                  unassignedCount > 0
                    ? `미배정 ${unassignedCount}`
                    : '미배정',
              },
              { id: 'mine' as const, label: '내 담당' },
              { id: 'all' as const, label: '전체' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={cn(
                'h-7 rounded-ds-sm px-2.5 text-sm transition-colors',
                scope === item.id
                  ? 'bg-bg font-medium text-text'
                  : 'font-normal text-text-secondary hover:text-text',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setUrgentOnly((v) => !v)}
          className={cn(
            'inline-flex h-8 items-center rounded-ds-sm border px-2.5 text-sm font-medium transition-colors',
            urgentOnly
              ? 'border-warning bg-warning/10 text-warning'
              : 'border-border bg-transparent text-text-secondary hover:bg-bg hover:text-text',
          )}
          aria-pressed={urgentOnly}
        >
          긴급만
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : items.length === 0 ? (
          <EmptyState
            title={
              scope === 'unassigned' ? '미배정 분쟁이 없어요' : '분쟁이 없어요'
            }
            description={
              scope === 'unassigned'
                ? '새 접수가 오면 여기 쌓여요. 오른쪽에서 다른 대기 업무를 확인할 수 있어요.'
                : '필터를 바꾸거나 새 분쟁을 기다려 주세요.'
            }
            icon={<InboxIcon size={28} strokeWidth={1.5} />}
          />
        ) : (
          items.map((row) => {
            const slaMinutes =
              row.status === 'OPEN_UNASSIGNED'
                ? SLA_UNASSIGNED_MINUTES
                : SLA_ASSIGNED_MINUTES
            const unread = unreadById[row.id] ?? 0
            const title = disputeReasonLabel(row.reasonCode)
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => selectDispute(row.id, title)}
                className={cn(
                  'w-full border-b border-border px-3.5 py-3 text-left transition-colors',
                  selectedId === row.id ? 'bg-brand-soft' : 'hover:bg-bg',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-sm font-medium text-text">
                    {title}
                  </p>
                  <RelativeTime
                    iso={row.requestedAt}
                    warnAfterMinutes={slaMinutes}
                    className="shrink-0 text-sm"
                  />
                </div>
                <p className="mt-0.5 truncate text-sm text-text-tertiary">
                  {row.disputeNumber}
                </p>
                <p className="mt-1 truncate text-sm text-text-secondary">
                  {formatCoinAmount(row.paymentAmount)}원
                </p>
                <p className="mt-0.5 truncate text-sm text-text-tertiary">
                  {disputeQueueSubtitle(row.reasonCode)}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Badge tone={disputeStatusTone(row.status)}>
                    {disputeStatusLabel(row.status)}
                  </Badge>
                  {row.status === 'OPEN_UNASSIGNED' &&
                  minutesSince(row.requestedAt) >= SLA_UNASSIGNED_MINUTES ? (
                    <Badge tone="danger">대기 지연</Badge>
                  ) : null}
                  {unread > 0 ? (
                    <Badge tone="brand">안읽음 {unread}</Badge>
                  ) : null}
                </div>
              </button>
            )
          })
        )}
      </div>
    </>
  )

  const main = selectedId ? (
    <DisputeWorkbenchPane
      disputeId={selectedId}
      sessionUserId={sessionUser?.id ?? null}
      onInspect={openInspector}
      showResolveFooter={!isXl && !sheetOpen}
      resolvePickerOpen={resolvePickerOpen}
      onOpenResolve={() => setResolvePickerOpen(true)}
      onCloseResolve={() => setResolvePickerOpen(false)}
    />
  ) : (
    <NextActionPanel
      currentType="dispute"
      title="분쟁을 선택하거나 다른 대기 업무로"
      description="왼쪽에서 분쟁을 고르면 상담이 열려요. 다른 대기 건이 있으면 아래에서 바로 이동할 수 있어요."
    />
  )

  return (
    <WorkbenchLayout
      queue={queuePanel}
      main={main}
      inspector={inspector}
      showInspector={Boolean(selectedId)}
      inspectorOpen={Boolean(selectedId && sheetOpen)}
      onInspectorClose={() => setSheetOpen(false)}
    />
  )
}

function minutesSince(iso: string): number {
  return Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60_000),
  )
}
