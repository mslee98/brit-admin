import { httpRequest } from '@/shared/api/httpClient'
import { useMockApi } from '@/shared/api/types'
import {
  clearSession,
  setSession,
  type SessionUser,
} from '@/shared/auth/session'

export type LoginResult = {
  user: SessionUser
  tokens: {
    accessToken: string
    refreshToken: string
    expiresInSec: number
  }
}

async function loginHttp(
  loginId: string,
  password: string,
): Promise<LoginResult> {
  return httpRequest<LoginResult>('/auth/login', {
    method: 'POST',
    body: { loginId, password },
    auth: false,
  })
}

async function loginMock(
  loginId: string,
  _password: string,
): Promise<LoginResult> {
  return {
    user: {
      id: 'admin-1',
      loginId: loginId || 'sysadmin',
      nickname: 'sysadmin',
      phoneE164: '+821099999999',
    },
    tokens: {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      expiresInSec: 3600,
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
        await httpRequest<void>('/auth/logout', {
          method: 'POST',
          empty: true,
        })
      } catch {
        // ignore logout API failure — still clear local session
      }
    }
    clearSession()
  },
}
