export type ContextTabId = 'trade' | 'parties' | 'evidence' | 'events'

export const CONTEXT_TAB_IDS: readonly ContextTabId[] = [
  'trade',
  'parties',
  'evidence',
  'events',
]

export function isContextTabId(value: string): value is ContextTabId {
  return (CONTEXT_TAB_IDS as readonly string[]).includes(value)
}

export type InspectorPartyRole = 'buyer' | 'seller'

export type InspectorView =
  | { kind: 'context'; tab: ContextTabId }
  | { kind: 'customer'; userId: string; role: InspectorPartyRole }
  | { kind: 'trade' }

export const DEFAULT_CONTEXT_TAB: ContextTabId = 'trade'

export const DEFAULT_INSPECTOR_VIEW: InspectorView = {
  kind: 'context',
  tab: DEFAULT_CONTEXT_TAB,
}

/** xl 인라인 Inspector. `useXlBreakpoint` matchMedia와 맞출 것. */
export const INSPECTOR_XL_MIN_WIDTH_PX = 1280

/** Tailwind `w-[360px]`와 맞출 것. */
export const INSPECTOR_COLUMN_WIDTH_PX = 360

export const INSPECTOR_TIMELINE_PAGE_SIZE = 5

export const TRADE_INSPECTOR_RECENT_EVENT_COUNT = 6
