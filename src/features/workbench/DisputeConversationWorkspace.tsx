import { EmptyState } from '@/design-system'
import { DisputeWorkbenchPane } from '@/features/inbox/DisputeWorkbenchPane'
import { InspectorSlot } from '@/features/inbox/InspectorSlot'
import {
  DEFAULT_CONTEXT_TAB,
  DEFAULT_INSPECTOR_VIEW,
  type ContextTabId,
  type InspectorView,
} from '@/features/inbox/inspectorView'
import {
  WorkbenchLayout,
  useWorkbenchXl,
} from '@/features/workbench/WorkbenchLayout'
import { getSessionUser } from '@/shared/auth/session'
import { useEffect, useRef, useState, type ReactNode } from 'react'

type Props = {
  disputeId: string
  queue: ReactNode
}

/** Unified Queue + 분쟁 Conversation + Inspector */
export function DisputeConversationWorkspace({ disputeId, queue }: Props) {
  const sessionUser = getSessionUser()
  const isXl = useWorkbenchXl()
  const [inspectorView, setInspectorView] = useState<InspectorView>(
    DEFAULT_INSPECTOR_VIEW,
  )
  const [sheetOpen, setSheetOpen] = useState(false)
  const [resolvePickerOpen, setResolvePickerOpen] = useState(false)
  const lastContextTab = useRef<ContextTabId>(DEFAULT_CONTEXT_TAB)

  useEffect(() => {
    setInspectorView(DEFAULT_INSPECTOR_VIEW)
    lastContextTab.current = DEFAULT_CONTEXT_TAB
    setSheetOpen(false)
    setResolvePickerOpen(false)
  }, [disputeId])

  function openInspector(next: InspectorView) {
    if (next.kind === 'context') {
      lastContextTab.current = next.tab
    }
    setInspectorView(next)
    if (!isXl) setSheetOpen(true)
  }

  return (
    <WorkbenchLayout
      queue={queue}
      main={
        <DisputeWorkbenchPane
          disputeId={disputeId}
          sessionUserId={sessionUser?.id ?? null}
          onInspect={openInspector}
          showResolveFooter={!isXl && !sheetOpen}
          resolvePickerOpen={resolvePickerOpen}
          onOpenResolve={() => setResolvePickerOpen(true)}
          onCloseResolve={() => setResolvePickerOpen(false)}
        />
      }
      inspector={
        <InspectorSlot
          disputeId={disputeId}
          view={inspectorView}
          onViewChange={openInspector}
          onBack={() =>
            setInspectorView({
              kind: 'context',
              tab: lastContextTab.current,
            })
          }
          onResolve={() => setResolvePickerOpen(true)}
        />
      }
      showInspector
      inspectorOpen={sheetOpen}
      onInspectorClose={() => setSheetOpen(false)}
    />
  )
}

export function WorkbenchIdleMain() {
  return (
    <EmptyState
      title="업무를 선택하세요"
      description="왼쪽 목록에서 처리할 업무를 고르면 여기에 열려요."
    />
  )
}
