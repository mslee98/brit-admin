const STORAGE_PREFIX = 'brit.inbox.unread.'

export function loadDisputeUnread(
  adminUserId: string | null,
): Record<string, number> {
  if (!adminUserId) return {}
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${adminUserId}`)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }
    const next: Record<string, number> = {}
    for (const [id, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && value > 0) next[id] = value
    }
    return next
  } catch {
    return {}
  }
}

export function saveDisputeUnread(
  adminUserId: string | null,
  unread: Record<string, number>,
): void {
  if (!adminUserId) return
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${adminUserId}`, JSON.stringify(unread))
  } catch {
    // quota / private mode
  }
}
