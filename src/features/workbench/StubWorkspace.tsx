import { EmptyState } from '@/design-system'
import { NextActionPanel } from '@/features/workbench/NextActionPanel'
import { WorkbenchLayout } from '@/features/workbench/WorkbenchLayout'
import {
  WORKBENCH_TYPE_LABEL,
  type WorkbenchType,
} from '@/features/workbench/workbenchTypes'
import { Layers } from 'lucide-react'

type Props = {
  type: Exclude<WorkbenchType, 'dispute' | 'inquiry'>
}

/** Phase 2에서 Review/Recovery 본문을 꽂을 자리. */
export function StubWorkspace({ type }: Props) {
  const label = WORKBENCH_TYPE_LABEL[type]

  return (
    <WorkbenchLayout
      queue={
        <div className="flex min-h-0 flex-1 flex-col">
          <EmptyState
            title={`${label} 큐`}
            description="Phase 2에서 이 유형의 대기 목록을 연결해요. 오른쪽에서 다른 대기 업무로 이동할 수 있어요."
            icon={<Layers size={28} strokeWidth={1.5} />}
          />
        </div>
      }
      main={<NextActionPanel currentType={type} />}
      showInspector={false}
      inspectorOpen={false}
      onInspectorClose={() => undefined}
    />
  )
}
