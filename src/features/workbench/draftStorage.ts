function draftKey(type: string, id: string): string {
  return `workbench:${type}:${id}:draft`
}

export function loadWorkbenchDraft(type: string, id: string): string {
  try {
    return sessionStorage.getItem(draftKey(type, id)) ?? ''
  } catch {
    return ''
  }
}

export function saveWorkbenchDraft(
  type: string,
  id: string,
  text: string,
): void {
  try {
    const key = draftKey(type, id)
    if (!text.trim()) {
      sessionStorage.removeItem(key)
      return
    }
    sessionStorage.setItem(key, text)
  } catch {
    /* ignore */
  }
}

export function clearWorkbenchDraft(type: string, id: string): void {
  try {
    sessionStorage.removeItem(draftKey(type, id))
  } catch {
    /* ignore */
  }
}

export function hasWorkbenchDraft(type: string, id: string): boolean {
  return loadWorkbenchDraft(type, id).trim().length > 0
}

/** 미저장 draft가 있으면 confirm. 이동해도 되면 true. */
export function confirmLeaveDraft(type: string, id: string | null): boolean {
  if (!id || !hasWorkbenchDraft(type, id)) return true
  return window.confirm(
    '작성 중인 메시지가 있어요. 다른 건으로 이동할까요?',
  )
}
