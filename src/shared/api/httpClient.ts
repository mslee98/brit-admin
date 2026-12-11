import {
  ApiError,
  CODE_MESSAGES_FALLBACK,
  NETWORK_ERROR_CODE,
  REQUEST_TIMEOUT_CODE,
  type ApiErrorBody,
} from '@/shared/api/types'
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
  /** 응답 대기 상한(ms). 기본 DEFAULT_REQUEST_TIMEOUT_MS. */
  timeoutMs?: number
  /** 'blob'이면 본문을 Blob으로 돌려준다 (파일 내려받기) */
  responseType?: 'json' | 'blob'
}

/** 응답이 이 시간 안에 오지 않으면 REQUEST_TIMEOUT으로 끊는다. 무한 로딩을 막기 위한 상한이다. */
export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000

/** 파일 업로드·내려받기 응답 대기 상한(ms) — 최대 10MB × 5개를 생각한 값 */
export const FILE_REQUEST_TIMEOUT_MS = 60_000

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
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    responseType = 'json',
  } = options
  // multipart는 브라우저가 boundary를 붙인 Content-Type을 직접 정한다
  const isFormData = body instanceof FormData

  const doFetch = async (): Promise<Response> => {
    const headers: Record<string, string> = { ...extraHeaders }

    if (body !== undefined && !isFormData) {
      headers['Content-Type'] = 'application/json'
    }

    if (auth) {
      const token = getAccessToken()
      if (token) headers.Authorization = `Bearer ${token}`
    }

    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    try {
      return await fetch(
        `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`,
        {
          method,
          headers,
          body: isFormData
            ? body
            : body !== undefined
              ? JSON.stringify(body)
              : undefined,
          signal: controller.signal,
        },
      )
    } catch {
      // 타임아웃은 서버에서 처리됐을 수 있다 — 실패와 구분해 code로 알린다.
      throw new ApiError(
        timedOut
          ? {
              statusCode: 0,
              code: REQUEST_TIMEOUT_CODE,
              message: CODE_MESSAGES_FALLBACK.REQUEST_TIMEOUT,
            }
          : {
              statusCode: 0,
              code: NETWORK_ERROR_CODE,
              message: CODE_MESSAGES_FALLBACK.NETWORK_ERROR,
            },
      )
    } finally {
      clearTimeout(timer)
    }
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

  if (responseType === 'blob' && res.ok) {
    return (await res.blob()) as T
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
