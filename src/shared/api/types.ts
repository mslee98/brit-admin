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

/** 응답이 늦어 결과를 모르는 상태. 실패로 단정하지 말고 상태를 다시 조회한다. */
export const REQUEST_TIMEOUT_CODE = 'REQUEST_TIMEOUT'
/** 서버에 닿지 못함(오프라인·CORS·DNS 등). */
export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

export const CODE_MESSAGES_FALLBACK = {
  REQUEST_TIMEOUT:
    '응답이 늦어요. 요청이 처리됐을 수 있으니 화면을 새로 불러온 뒤 결과를 확인해 주세요.',
  NETWORK_ERROR: '서버에 연결하지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.',
} as const

export function isRequestTimeoutError(error: unknown): boolean {
  return error instanceof ApiError && error.code === REQUEST_TIMEOUT_CODE
}

const CODE_MESSAGES: Record<string, string> = {
  ...CODE_MESSAGES_FALLBACK,
  UNAUTHORIZED: '로그인이 필요하거나 로그인이 만료됐어요.',
  FORBIDDEN: '권한이 없어요.',
  DASHBOARD_INVALID_PERIOD: '볼 수 없는 기간이에요. 미래 날짜인지 확인해 주세요.',
  DASHBOARD_RANGE_TOO_LARGE: '한 번에 볼 수 있는 기간을 넘었어요.',
  USER_NOT_FOUND: '사용자를 찾을 수 없어요.',
  USER_APPROVAL_NOT_PENDING: '이미 승인·반려된 요청이에요.',
  USER_APPROVAL_CHECKLIST_INCOMPLETE: '승인 전 확인 항목을 모두 체크해 주세요.',
  INVALID_STATUS_TRANSITION: '현재 상태에서는 요청한 작업을 할 수 없어요.',
  CANNOT_MODIFY_SELF: '본인 계정은 변경할 수 없어요.',
  ADMIN_NOT_FOUND: '관리자를 찾을 수 없어요.',
  ALREADY_ADMIN: '이미 활성 관리자 역할이 있어요.',
  USER_NOT_ACTIVE: 'ACTIVE 사용자만 관리자로 등록할 수 있어요.',
  ADMIN_ALREADY_ACTIVE: '이미 운영 중인 관리자예요.',
  ADMIN_ROLE_REQUIRED: '관리자 권한이 없어요.',
  LAST_SYS_ADMIN_REQUIRED:
    '마지막 시스템 관리자는 멈추거나 권한을 뺄 수 없어요.',
  SELF_DEACTIVATION_NOT_ALLOWED: '본인 관리 업무는 멈출 수 없어요.',
  SELF_PERMISSION_ESCALATION_NOT_ALLOWED:
    '본인 조회 권한은 스스로 올릴 수 없어요.',
  INSUFFICIENT_ADMIN_LEVEL: '더 높은 등급의 관리자는 바꿀 수 없어요.',
  BANK_NOT_FOUND: '은행을 찾을 수 없어요.',
  DUPLICATE_BANK_CODE: '이미 등록된 은행 코드예요.',
  BANK_ALREADY_ACTIVE: '이미 활성 상태인 은행이에요.',
  BANK_ALREADY_INACTIVE: '이미 비활성 상태인 은행이에요.',
  INVALID_MAINTENANCE_TIME:
    '점검 시작·종료 시각은 둘 다 입력하거나 둘 다 비워 주세요.',
  BANK_ICON_REQUIRED: '활성화하려면 아이콘 정보가 필요해요.',
  TRADE_NOT_FOUND: '거래를 찾을 수 없어요.',
  TRADE_INVALID_STATUS: '현재 거래 상태에서는 할 수 없는 행동이에요.',
  TRADE_DISPUTE_ALREADY_EXISTS: '이미 분쟁이 열린 거래예요.',
  TRADE_DISPUTE_NOT_FOUND: '분쟁을 찾을 수 없어요.',
  TRADE_DISPUTE_ALREADY_RESOLVED: '이미 처리된 분쟁이에요.',
  TRADE_DISPUTE_CLOSED: '종료된 분쟁에는 메시지를 보낼 수 없어요.',
  TRADE_DISPUTE_NOT_ASSIGNED: '담당자가 배정된 뒤에 메시지를 보낼 수 있어요.',
  DISPUTE_ALREADY_ASSIGNED: '이미 담당자가 배정된 분쟁이에요.',
  TRADE_ALREADY_COMPLETED: '이미 완료된 거래예요.',
  TRADE_ALREADY_CANCELLED: '이미 취소된 거래예요.',
  MATCHING_POLICY_NOT_FOUND: '매칭 정책을 찾을 수 없어요.',
  BUY_ORDER_NOT_FOUND: '구매 주문을 찾을 수 없어요.',
  SELL_ORDER_NOT_FOUND: '판매 주문을 찾을 수 없어요.',
  COIN_WALLET_NOT_FOUND: 'Coin 지갑을 찾을 수 없어요.',
  COIN_WALLET_SUSPENDED: '정지된 Coin 지갑이에요. 지금은 변경할 수 없어요.',
  COIN_BALANCE_INSUFFICIENT: 'Coin 잔액이 부족해요.',
  COIN_SELLABLE_BALANCE_INSUFFICIENT: '판매 가능 Coin 잔액이 부족해요.',
  ADMIN_COIN_ADJUSTMENT_NOT_ALLOWED:
    '판매 가능 Coin은 시스템 관리자만 지급할 수 있어요.',
  COIN_USER_NOT_ACTIVE: 'ACTIVE 사용자만 Coin을 변경할 수 있어요.',
  COIN_PURCHASE_NOT_FOUND: '충전 요청을 찾을 수 없어요.',
  COIN_TRANSACTION_ALREADY_PROCESSED: '이미 처리된 충전 요청이에요.',
  INVALID_COIN_AMOUNT: 'Coin 금액이 올바르지 않아요.',
  BANK_ACCOUNT_CHANGE_PENDING: '이미 심사 중인 계좌 변경 신청이 있어요.',
  BANK_ACCOUNT_NOT_FOUND: '계좌를 찾을 수 없어요.',
  BANK_ACCOUNT_NOT_PENDING: '이미 처리된 계좌 변경 신청이에요.',
  BANK_ACCOUNT_REJECTION_REASON_REQUIRED: '거절 사유를 입력해 주세요.',
  ACTIVE_BANK_ACCOUNT_REQUIRED: '사용 중인 계좌가 있어야 변경할 수 있어요.',
  IDEMPOTENCY_KEY_REQUIRED: 'Idempotency-Key 헤더가 필요해요.',
  INVALID_IDEMPOTENCY_KEY: 'Idempotency-Key는 UUID여야 해요.',
  IDEMPOTENCY_KEY_CONFLICT: '동일한 키로 다른 내용의 요청이 이미 있어요.',
  REQUEST_IN_PROGRESS: '동일한 요청이 처리 중이에요. 잠시 후 다시 시도해 주세요.',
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
