export const WORKBENCH_TYPES = [
  'dispute',
  'inquiry',
  'registration',
  'bank',
  'purchase',
  'timeout',
  'recon',
] as const

export type WorkbenchType = (typeof WORKBENCH_TYPES)[number]

export const WORKBENCH_FILTER_TYPES = ['all', ...WORKBENCH_TYPES] as const

export type WorkbenchFilterType = (typeof WORKBENCH_FILTER_TYPES)[number]

export const WORKBENCH_TYPE_LABEL: Record<WorkbenchType, string> = {
  dispute: '분쟁',
  inquiry: '일반 상담',
  registration: '가입 심사',
  bank: '계좌 변경',
  purchase: '충전',
  timeout: '입금 초과',
  recon: '대사',
}

export const WORKBENCH_FILTER_LABEL: Record<WorkbenchFilterType, string> = {
  all: '전체 업무',
  ...WORKBENCH_TYPE_LABEL,
}

export function isWorkbenchType(value: string | null): value is WorkbenchType {
  return (
    value != null && (WORKBENCH_TYPES as readonly string[]).includes(value)
  )
}

export function isWorkbenchFilterType(
  value: string | null,
): value is WorkbenchFilterType {
  return (
    value != null &&
    (WORKBENCH_FILTER_TYPES as readonly string[]).includes(value)
  )
}

export function workbenchPath(
  type: WorkbenchFilterType,
  id?: string | null,
  extra?: Record<string, string>,
): string {
  const params = new URLSearchParams()
  params.set('type', type)
  if (id) params.set('id', id)
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      params.set(k, v)
    }
  }
  return `/workbench?${params.toString()}`
}
