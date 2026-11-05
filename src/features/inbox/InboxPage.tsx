import {
  AdminActionDrawer,
  Badge,
  EmptyState,
  FilterBar,
  FilterChip,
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
  INSPECTOR_COLUMN_WIDTH_PX,
  type ContextTabId,
  type InspectorView,
} from '@/features/inbox/inspectorView'
import { useXlBreakpoint } from '@/features/inbox/useXlBreakpoint'
import {
  disputeQueueSubtitle,
  disputeReasonLabel,
  disputeReasonOptions,
  disputeStatusLabel,
  disputeStatusTone,
} from '@/features/inbox/disputeCopy'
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

type QueueFilter = 'mine' | 'unassigned' | 'urgent' | 'all'

/** Inspector 상태는 여기만. Chat/Workbench는 inspector view와 분리해서 remount하지 않는다. */
export function InboxPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('id')
  const sessionUser = getSessionUser()
  const queryClient = useQueryClient()

  const toast = useToast()
  const [queue, setQueue] = useState<QueueFilter>('unassigned')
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
  const isXl = useXlBreakpoint()

  const searchParamsForApi: DisputeSearchParams = {
    assignee:
      queue === 'unassigned'
        ? 'unassigned'
        : queue === 'mine'
          ? 'me'
          : undefined,
    priority: queue === 'urgent' ? 'HIGH' : undefined,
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
    queryFn: () =>
      disputesApi.search({ assignee: 'unassigned', size: 1 }),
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
      if (queue === 'all') {
        const aUn = a.status === 'OPEN_UNASSIGNED' ? 0 : 1
        const bUn = b.status === 'OPEN_UNASSIGNED' ? 0 : 1
        if (aUn !== bUn) return aUn - bUn
      }
      return new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime()
    })
  }, [data?.items, queue])
  const firstId = items[0]?.id

  useEffect(() => {
    if (!selectedId && firstId) {
      setSearchParams({ id: firstId }, { replace: true })
    }
  }, [firstId, selectedId, setSearchParams])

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
  ) : (
    <EmptyState
      title="보조 정보"
      description="분쟁을 선택하면 거래·사용자·이벤트가 표시됩니다."
    />
  )

  return (
    <div className="flex h-full min-h-0">
      <section className="flex w-[300px] shrink-0 flex-col border-r border-border bg-surface">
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
        <div className="flex flex-wrap gap-1.5 border-b border-border px-3 py-2">
          <FilterChip
            active={queue === 'unassigned'}
            onClick={() => setQueue('unassigned')}
            label="미배정"
            count={unassignedCount}
          />
          <FilterChip
            active={queue === 'mine'}
            onClick={() => setQueue('mine')}
            label="내 담당"
          />
          <FilterChip
            active={queue === 'urgent'}
            onClick={() => setQueue('urgent')}
            label="긴급"
          />
          <FilterChip
            active={queue === 'all'}
            onClick={() => setQueue('all')}
            label="전체"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <p className="p-4 text-sm text-text-secondary">불러오는 중이에요…</p>
          ) : items.length === 0 ? (
            <EmptyState
              title={
                queue === 'unassigned'
                  ? '미배정 분쟁이 없어요'
                  : '분쟁이 없어요'
              }
              description={
                queue === 'unassigned'
                  ? '새 접수가 오면 여기 쌓여요. 다른 필터로 담당 건을 볼 수 있어요.'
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
              return (
              <button
                key={row.id}
                type="button"
                onClick={() => setSearchParams({ id: row.id })}
                className={cn(
                  'w-full border-b border-border px-3.5 py-3 text-left transition-colors',
                  selectedId === row.id ? 'bg-brand-soft' : 'hover:bg-bg',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-sm font-medium text-text">
                    {disputeReasonLabel(row.reasonCode)}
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
      </section>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface">
        {selectedId ? (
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
          <EmptyState
            title="분쟁을 선택하세요"
            description="왼쪽 목록에서 처리할 분쟁을 고르면 상담 화면이 열려요."
            icon={<InboxIcon size={28} strokeWidth={1.5} />}
          />
        )}
      </section>

      {/* xl: 인라인. 미만: chrome=none Sheet. 전환 시 Slot만 remount되고 Chat은 유지된다. */}
      {isXl ? (
        <section
          className="flex shrink-0 flex-col border-l border-border bg-surface"
          style={{ width: INSPECTOR_COLUMN_WIDTH_PX }}
        >
          {inspector}
        </section>
      ) : (
        <AdminActionDrawer
          chrome="none"
          size="sm"
          open={Boolean(selectedId && sheetOpen)}
          title="상담 정보"
          onClose={() => setSheetOpen(false)}
        >
          {inspector}
        </AdminActionDrawer>
      )}
    </div>
  )
}

function minutesSince(iso: string): number {
  return Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60_000),
  )
}
