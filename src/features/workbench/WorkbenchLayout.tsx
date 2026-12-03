import { AdminActionDrawer } from '@/design-system'
import { INSPECTOR_COLUMN_WIDTH_PX } from '@/features/inbox/inspectorView'
import { useXlBreakpoint } from '@/features/inbox/useXlBreakpoint'
import type { ReactNode } from 'react'

type Props = {
  queue: ReactNode
  main: ReactNode
  inspector?: ReactNode
  /** false면 Inspector 열을 숨기고 Main이 가로를 채운다. */
  showInspector?: boolean
  inspectorOpen: boolean
  onInspectorClose: () => void
  inspectorTitle?: string
}

/**
 * Queue | Main | Inspector 3열 셸.
 * xl: Inspector 인라인. 미만: Sheet. Main(채팅 등)은 remount하지 않는다.
 */
export function WorkbenchLayout({
  queue,
  main,
  inspector = null,
  showInspector = true,
  inspectorOpen,
  onInspectorClose,
  inspectorTitle = '상담 정보',
}: Props) {
  const isXl = useXlBreakpoint()
  const inspectorVisible = showInspector

  return (
    <div className="flex h-full min-h-0">
      <section className="flex w-[300px] shrink-0 flex-col border-r border-border bg-surface">
        {queue}
      </section>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface">
        {main}
      </section>

      {inspectorVisible && isXl ? (
        <section
          className="flex shrink-0 flex-col border-l border-border bg-surface"
          style={{ width: INSPECTOR_COLUMN_WIDTH_PX }}
        >
          {inspector}
        </section>
      ) : null}

      {inspectorVisible && !isXl ? (
        <AdminActionDrawer
          chrome="none"
          size="sm"
          open={inspectorOpen}
          title={inspectorTitle}
          onClose={onInspectorClose}
        >
          {inspector}
        </AdminActionDrawer>
      ) : null}
    </div>
  )
}

export function useWorkbenchXl(): boolean {
  return useXlBreakpoint()
}
