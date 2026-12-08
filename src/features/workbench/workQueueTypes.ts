import type { WorkbenchType } from '@/features/workbench/workbenchTypes'

export const WORK_QUEUE_WINDOW = 30

export type WorkItemType = WorkbenchType

export type WorkQueueItem = {
  key: string
  type: WorkItemType
  referenceId: string
  title: string
  subjectLabel: string
  statusLabel: string
  createdAt: string
  updatedAt?: string
  /** 실데이터가 HIGH일 때만 */
  priority?: 'HIGH'
  partnerId?: string
  exchangeId?: string
  /** bank 등 사용자 연결 */
  userId?: string
  /** 큐 한 줄에 보일 금액 (bigint 문자열) */
  amount?: string
  amountUnit?: '원' | 'Coin'
  /** 배정형 업무만: 담당자가 있으면 true */
  assigned?: boolean
  capabilities: {
    assignable: boolean
    hasConversation: boolean
    hasInspector: boolean
  }
}

export type WorkQueueFilterType = 'all' | WorkItemType

export function workItemKey(type: WorkItemType, referenceId: string): string {
  return `${type}:${referenceId}`
}
