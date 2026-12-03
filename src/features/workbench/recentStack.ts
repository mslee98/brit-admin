import type { WorkbenchType } from '@/features/workbench/workbenchTypes'

const STORAGE_KEY = 'brit-admin:workbench-recent'
const MAX = 5

export type RecentWorkbenchItem = {
  type: WorkbenchType
  id: string
  title: string
  at: number
}

export function loadRecentStack(): RecentWorkbenchItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (row): row is RecentWorkbenchItem =>
          row != null &&
          typeof row === 'object' &&
          typeof (row as RecentWorkbenchItem).type === 'string' &&
          typeof (row as RecentWorkbenchItem).id === 'string' &&
          typeof (row as RecentWorkbenchItem).title === 'string' &&
          typeof (row as RecentWorkbenchItem).at === 'number',
      )
      .slice(0, MAX)
  } catch {
    return []
  }
}

export function pushRecent(item: Omit<RecentWorkbenchItem, 'at'>): RecentWorkbenchItem[] {
  const next: RecentWorkbenchItem[] = [
    { ...item, at: Date.now() },
    ...loadRecentStack().filter(
      (row) => !(row.type === item.type && row.id === item.id),
    ),
  ].slice(0, MAX)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore quota */
  }
  window.dispatchEvent(new Event('brit-admin:workbench-recent'))
  return next
}

export function subscribeRecentStack(onChange: () => void): () => void {
  const handler = () => onChange()
  window.addEventListener('storage', handler)
  window.addEventListener('brit-admin:workbench-recent', handler)
  return () => {
    window.removeEventListener('storage', handler)
    window.removeEventListener('brit-admin:workbench-recent', handler)
  }
}
