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

/**
 * 유형별 대기 시간 기준(분). warn = 주의 색, over = SLA 초과 색.
 * 운영 합의 전 가정값 — 확정되면 여기만 고친다 (docs/ops-review-2026-12-06.md §6.4).
 */
export const WORKBENCH_SLA_MINUTES: Record<
  WorkbenchType,
  { warn: number; over: number }
> = {
  dispute: { warn: 15, over: 30 },
  inquiry: { warn: 10, over: 30 },
  registration: { warn: 60, over: 240 },
  bank: { warn: 60, over: 240 },
  purchase: { warn: 15, over: 60 },
  timeout: { warn: 10, over: 30 },
  recon: { warn: 30, over: 120 },
}

/** 대기 시간이 SLA 초과 기준을 넘었는지 ('급한 일' 탭 기준) */
export function isSlaOver(
  type: WorkbenchType,
  sinceIso: string,
  now: number = Date.now(),
): boolean {
  const waited = (now - new Date(sinceIso).getTime()) / 60_000
  return waited >= WORKBENCH_SLA_MINUTES[type].over
}

export const WORKBENCH_FILTER_TYPES = ['all', ...WORKBENCH_TYPES] as const

export type WorkbenchFilterType = (typeof WORKBENCH_FILTER_TYPES)[number]

export const WORKBENCH_TYPE_LABEL: Record<WorkbenchType, string> = {
  dispute: '분쟁',
  inquiry: '일반 상담',
  registration: '가입 심사',
  bank: '계좌 변경',
  purchase: '충전',
  timeout: '입금 초과',
  recon: '결과 확인',
}

export const WORKBENCH_FILTER_LABEL: Record<WorkbenchFilterType, string> = {
  /** 긴급·SLA 초과만 모은 탭. id는 URL 호환을 위해 'all' 유지 */
  all: '급한 일',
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
