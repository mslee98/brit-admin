export type PaginationMeta = {
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export type PageResult<T> = {
  items: T[]
  pagination: PaginationMeta
}

export type ApiErrorBody = {
  statusCode: number
  code?: string
  message: string
  path?: string
  timestamp?: string
}

export class ApiError extends Error {
  statusCode: number
  code: string
  path?: string

  constructor(body: ApiErrorBody) {
    super(body.message)
    this.name = 'ApiError'
    this.statusCode = body.statusCode
    this.code = body.code ?? 'UNKNOWN'
    this.path = body.path
  }
}

const CODE_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: '로그인이 필요하거나 세션이 만료됐어요.',
  FORBIDDEN: '권한이 없어요.',
  USER_NOT_FOUND: '사용자를 찾을 수 없어요.',
  USER_APPROVAL_NOT_PENDING: '이미 승인·반려된 요청이에요.',
  USER_APPROVAL_CHECKLIST_INCOMPLETE: '승인 전 확인 항목을 모두 체크해 주세요.',
  INVALID_STATUS_TRANSITION: '현재 상태에서는 요청한 작업을 할 수 없어요.',
  CANNOT_MODIFY_SELF: '본인 계정은 변경할 수 없어요.',
}

export function formatApiError(error: unknown): string {
  if (error instanceof ApiError) {
    return CODE_MESSAGES[error.code] ?? error.message
  }
  if (error instanceof Error) return error.message
  return '요청 처리 중 오류가 발생했어요.'
}

export function useMockApi(): boolean {
  return import.meta.env.VITE_USE_MOCK === 'true'
}
