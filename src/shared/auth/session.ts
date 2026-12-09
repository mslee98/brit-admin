export type SessionUser = {
  id: string
  loginId: string
  nickname: string | null
  phoneE164: string
  roles: string[]
  adminLevel: number
  isLeader: boolean
}

type SessionState = {
  accessToken: string
  refreshToken: string
  expiresInSec: number
  user: SessionUser
}

const KEY = 'brit_admin_session'

function normalizeUser(user: SessionUser): SessionUser {
  return {
    id: user.id,
    loginId: user.loginId,
    nickname: user.nickname,
    phoneE164: user.phoneE164 ?? '',
    roles: Array.isArray(user.roles) ? user.roles : [],
    adminLevel: typeof user.adminLevel === 'number' ? user.adminLevel : 1,
    isLeader: Boolean(user.isLeader),
  }
}

export function getSession(): SessionState | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SessionState
    if (!parsed?.accessToken || !parsed?.user) return null
    return {
      ...parsed,
      user: normalizeUser(parsed.user),
    }
  } catch {
    return null
  }
}

export function getAccessToken(): string | null {
  return getSession()?.accessToken ?? null
}

export function getRefreshToken(): string | null {
  return getSession()?.refreshToken ?? null
}

export function getSessionUser(): SessionUser | null {
  return getSession()?.user ?? null
}

export function setSession(state: SessionState): void {
  localStorage.setItem(
    KEY,
    JSON.stringify({
      ...state,
      user: normalizeUser(state.user),
    }),
  )
}

export function updateTokens(tokens: {
  accessToken: string
  refreshToken: string
  expiresInSec: number
}): void {
  const current = getSession()
  if (!current) return
  setSession({
    ...current,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresInSec: tokens.expiresInSec,
  })
}

export function clearSession(): void {
  localStorage.removeItem(KEY)
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken())
}

export function isSysAdmin(user: SessionUser | null = getSessionUser()): boolean {
  return Boolean(user?.roles.includes('SYS_ADMIN'))
}

export function canListAdmins(
  user: SessionUser | null = getSessionUser(),
): boolean {
  if (!user) return false
  return isSysAdmin(user) || user.isLeader
}

/** 은행 기준정보 목록·상세 — 리더 또는 SYS_ADMIN */
export function canListBanks(
  user: SessionUser | null = getSessionUser(),
): boolean {
  return canListAdmins(user)
}

/** 은행 등록·수정·활성/비활성 — SYS_ADMIN만 */
export function canWriteBanks(
  user: SessionUser | null = getSessionUser(),
): boolean {
  return isSysAdmin(user)
}

/** 업체 목록·상세·담당자 — ADMIN / SYS_ADMIN */
export function canManagePartners(
  user: SessionUser | null = getSessionUser(),
): boolean {
  if (!user) return false
  return user.roles.includes('ADMIN') || user.roles.includes('SYS_ADMIN')
}

/** 업체 대시보드(수익·요율) — 리더 또는 SYS_ADMIN. 회원 대시보드는 활성 관리자 전원 */
export function canViewPartnerDashboard(
  user: SessionUser | null = getSessionUser(),
): boolean {
  return canListAdmins(user)
}

/**
 * 로그인 뒤 첫 화면 (D-1) — 리더·SYS_ADMIN은 업체 대시보드, 그 밖의 관리자는 워크벤치.
 * 로그인 전에 가려던 주소가 있으면 그쪽이 먼저다 (LoginPage `from`).
 */
export function homePath(user: SessionUser | null = getSessionUser()): string {
  return canViewPartnerDashboard(user) ? '/dashboard/partners' : '/workbench'
}

/** 늦은 입금·미입금·들어온 Coin·매칭 이력·정책 이력 — 리더 또는 SYS_ADMIN */
export function canManageTradeExceptions(
  user: SessionUser | null = getSessionUser(),
): boolean {
  return canListAdmins(user)
}

/** 매칭 정책 새 버전 생성 — SYS_ADMIN만 */
export function canWriteMatchingPolicy(
  user: SessionUser | null = getSessionUser(),
): boolean {
  return isSysAdmin(user)
}

/** 판매 가능 Coin 지급 — SYS_ADMIN만. 판매 불가 지급은 ADMIN+ */
export function canCreditSellableCoin(
  user: SessionUser | null = getSessionUser(),
): boolean {
  return isSysAdmin(user)
}
