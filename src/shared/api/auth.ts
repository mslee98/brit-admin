import { httpRequest } from '@/shared/api/httpClient'
import { useMockApi } from '@/shared/api/types'
import {
  clearSession,
  getRefreshToken,
  setSession,
  updateTokens,
  type SessionUser,
} from '@/shared/auth/session'

export type AdminLoginResult = {
  admin: {
    id: string
    loginId: string
    name: string
    roles: string[]
    adminLevel: number
    isLeader: boolean
    permissions: {
      canViewRevenue: boolean
      canViewFullIdentity: boolean
    }
  }
  tokens: {
    accessToken: string
    refreshToken: string
    expiresInSec: number
  }
}

export type LoginResult = {
  user: SessionUser
  tokens: {
    accessToken: string
    refreshToken: string
    expiresInSec: number
  }
}

function toLoginResult(result: AdminLoginResult): LoginResult {
  return {
    user: {
      id: result.admin.id,
      loginId: result.admin.loginId,
      nickname: result.admin.name,
      phoneE164: '',
      roles: result.admin.roles ?? [],
      adminLevel: result.admin.adminLevel ?? 1,
      isLeader: Boolean(result.admin.isLeader),
    },
    tokens: result.tokens,
  }
}

async function loginHttp(
  loginId: string,
  password: string,
): Promise<LoginResult> {
  const result = await httpRequest<AdminLoginResult>('/admin/auth/login', {
    method: 'POST',
    body: { loginId, password },
    auth: false,
    skipRefresh: true,
  })
  return toLoginResult(result)
}

async function loginMock(
  loginId: string,
  _password: string,
): Promise<LoginResult> {
  return {
    user: {
      id: 'admin-1',
      loginId: loginId || 'sysadmin',
      nickname: '시스템관리자',
      phoneE164: '+821099999999',
      roles: ['SYS_ADMIN'],
      adminLevel: 3,
      isLeader: true,
    },
    tokens: {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      expiresInSec: 900,
    },
  }
}

export const authApi = {
  async login(loginId: string, password: string): Promise<LoginResult> {
    const result = useMockApi()
      ? await loginMock(loginId, password)
      : await loginHttp(loginId, password)
    setSession({
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
      expiresInSec: result.tokens.expiresInSec,
      user: result.user,
    })
    return result
  },

  async logout(): Promise<void> {
    if (!useMockApi()) {
      try {
        const refreshToken = getRefreshToken()
        await httpRequest<void>('/admin/auth/logout', {
          method: 'POST',
          body: refreshToken ? { refreshToken } : {},
          empty: true,
          skipRefresh: true,
        })
      } catch {
        // ignore logout API failure — still clear local session
      }
    }
    clearSession()
  },
}

/** Shared by httpClient — keep out of authApi cycle consumers if needed */
export async function refreshAccessToken(): Promise<{
  accessToken: string
  refreshToken: string
  expiresInSec: number
}> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    throw new Error('NO_REFRESH_TOKEN')
  }

  const baseUrl =
    import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ??
    'http://localhost:3000/v1'

  const res = await fetch(`${baseUrl}/admin/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!res.ok) {
    throw new Error('REFRESH_FAILED')
  }

  const tokens = (await res.json()) as {
    accessToken: string
    refreshToken: string
    expiresInSec: number
  }
  updateTokens(tokens)
  return tokens
}
