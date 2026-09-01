import { ApiError, type ApiErrorBody } from '@/shared/api/types'
import { refreshAccessToken } from '@/shared/api/auth'
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
} from '@/shared/auth/session'

const baseUrl =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ??
  'http://localhost:3000/v1'

type RequestOptions = {
  method?: string
  body?: unknown
  headers?: Record<string, string>
  auth?: boolean
  /** Skip JSON parse for 204 */
  empty?: boolean
  /** Prevent refresh recursion on login/refresh/logout */
  skipRefresh?: boolean
}

let refreshPromise: Promise<void> | null = null

async function ensureRefreshed(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken()
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null
      })
  }
  await refreshPromise
}

export async function httpRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    headers: extraHeaders,
    auth = true,
    empty = false,
    skipRefresh = false,
  } = options

  const doFetch = async (): Promise<Response> => {
    const headers: Record<string, string> = { ...extraHeaders }

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }

    if (auth) {
      const token = getAccessToken()
      if (token) headers.Authorization = `Bearer ${token}`
    }

    return fetch(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  }

  let res = await doFetch()

  if (res.status === 401 && !skipRefresh && getRefreshToken()) {
    try {
      await ensureRefreshed()
      res = await doFetch()
    } catch {
      clearSession()
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
      throw new ApiError({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: '인증이 만료됐어요. 다시 로그인해 주세요.',
      })
    }
  }

  if (res.status === 401) {
    clearSession()
    if (window.location.pathname !== '/login') {
      window.location.assign('/login')
    }
    throw new ApiError({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: '인증이 만료됐어요. 다시 로그인해 주세요.',
    })
  }

  if (res.status === 204 || empty) {
    if (!res.ok) {
      throw await toApiError(res)
    }
    return undefined as T
  }

  const text = await res.text()
  const data = text ? (JSON.parse(text) as unknown) : null

  if (!res.ok) {
    throw toApiErrorFromBody(res.status, data)
  }

  return data as T
}

async function toApiError(res: Response): Promise<ApiError> {
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  return toApiErrorFromBody(res.status, data)
}

function toApiErrorFromBody(status: number, data: unknown): ApiError {
  if (data && typeof data === 'object' && 'message' in data) {
    const body = data as ApiErrorBody
    return new ApiError({
      statusCode: body.statusCode ?? status,
      code: body.code,
      message: body.message,
      path: body.path,
      timestamp: body.timestamp,
    })
  }
  return new ApiError({
    statusCode: status,
    code: 'UNKNOWN',
    message: `요청 실패 (${status})`,
  })
}

export function getApiBaseUrl(): string {
  return baseUrl
}
