export type SessionUser = {
  id: string
  loginId: string
  nickname: string | null
  phoneE164: string
}

type SessionState = {
  accessToken: string
  refreshToken: string
  expiresInSec: number
  user: SessionUser
}

const KEY = 'brit_admin_session'

export function getSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return JSON.parse(raw) as SessionState
  } catch {
    return null
  }
}

export function getAccessToken(): string | null {
  return getSession()?.accessToken ?? null
}

export function getSessionUser(): SessionUser | null {
  return getSession()?.user ?? null
}

export function setSession(state: SessionState): void {
  localStorage.setItem(KEY, JSON.stringify(state))
}

export function clearSession(): void {
  localStorage.removeItem(KEY)
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken())
}
