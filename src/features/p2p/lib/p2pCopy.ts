import type {
  BuyOrderStatus,
  SellOrderStatus,
  TradeStatus,
} from '@/shared/types/p2p'

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger'

export const tradeLabels = {
  pageTitle: '거래 관리',
  pageDescription:
    '매칭된 거래를 조회하고, 입금 지연 같은 예외만 처리해요. 강제 완료·취소는 분쟁 단계에서 다뤄요.',
  emptyNotFoundTitle: '거래를 찾을 수 없어요',
  tabAll: '전체',
  tabWaitingPayment: '입금 대기',
  tabWaitingSeller: '판매자 확인 대기',
  tabTimeout: '시간 초과',
  tabDisputed: '분쟁',
  tabClosed: '완료·취소',
  keywordPlaceholder: '거래번호, 주문번호, 이름, 로그인 ID',
  colTrade: '거래',
  colBuyer: '구매자',
  colSeller: '판매자',
  colAmount: '금액',
  colStatus: '상태',
  colDue: '제한시간',
  colCreated: '생성',
  tabSummary: '요약',
  tabEvents: '이벤트',
  tabLots: 'Coin Lot',
  actionLate: '늦은 입금 확인',
  actionUnpaid: '미입금 확정',
  actionDispute: '분쟁 전환',
} as const

export const orderLabels = {
  pageTitle: '주문 관리',
  pageDescription:
    '구매·판매 주문이 매칭되고 있는지 확인해요. 금액과 상태는 직접 바꿀 수 없어요.',
  tabBuy: '구매 주문',
  tabSell: '판매 주문',
  emptyBuyNotFound: '구매 주문을 찾을 수 없어요',
  emptySellNotFound: '판매 주문을 찾을 수 없어요',
  keywordPlaceholder: '주문번호, 이름, 로그인 ID',
} as const

export const matchingPolicyLabels = {
  pageTitle: '매칭 정책',
  pageDescription:
    '분할 비율·입금/확인 제한시간·재매칭 횟수를 버전으로 관리해요. 기존 주문·거래에는 소급되지 않아요.',
  createCta: '새 정책 버전',
  emptyNoPermissionTitle: '정책 이력을 볼 권한이 없어요',
  emptyNoPermissionDescription:
    '활성 정책은 모든 관리자가 볼 수 있어요. 이력과 변경은 리더 또는 시스템 관리자만 가능해요.',
} as const

export function tradeStatusLabel(status: TradeStatus): string {
  switch (status) {
    case 'WAITING_BUYER_PAYMENT':
      return '입금 대기'
    case 'PAYMENT_TIMEOUT':
      return '입금 시간 초과'
    case 'WAITING_SELLER_CONFIRMATION':
      return '판매자 확인 대기'
    case 'COIN_TRANSFERRING':
      return 'Coin 이전 중'
    case 'DISPUTED':
      return '분쟁'
    case 'COMPLETED':
      return '완료'
    case 'CANCELLED':
      return '취소'
  }
}

export function tradeStatusTone(status: TradeStatus): Tone {
  switch (status) {
    case 'WAITING_BUYER_PAYMENT':
      return 'warning'
    case 'PAYMENT_TIMEOUT':
      return 'danger'
    case 'WAITING_SELLER_CONFIRMATION':
      return 'brand'
    case 'COIN_TRANSFERRING':
      return 'brand'
    case 'DISPUTED':
      return 'danger'
    case 'COMPLETED':
      return 'success'
    case 'CANCELLED':
      return 'neutral'
  }
}

export function buyOrderStatusLabel(status: BuyOrderStatus): string {
  switch (status) {
    case 'MATCHING':
      return '매칭 중'
    case 'MATCHED':
      return '매칭됨'
    case 'COMPLETED':
      return '완료'
    case 'CANCELLED':
      return '취소'
    case 'EXPIRED':
      return '만료'
  }
}

export function buyOrderStatusTone(status: BuyOrderStatus): Tone {
  switch (status) {
    case 'MATCHING':
      return 'warning'
    case 'MATCHED':
      return 'brand'
    case 'COMPLETED':
      return 'success'
    case 'CANCELLED':
    case 'EXPIRED':
      return 'neutral'
  }
}

export function sellOrderStatusLabel(status: SellOrderStatus): string {
  switch (status) {
    case 'OPEN':
      return '대기'
    case 'PARTIALLY_MATCHED':
      return '부분 매칭'
    case 'FULLY_RESERVED':
      return '전액 예약'
    case 'COMPLETED':
      return '완료'
    case 'CANCELLED':
      return '취소'
  }
}

export function sellOrderStatusTone(status: SellOrderStatus): Tone {
  switch (status) {
    case 'OPEN':
      return 'brand'
    case 'PARTIALLY_MATCHED':
      return 'warning'
    case 'FULLY_RESERVED':
      return 'warning'
    case 'COMPLETED':
      return 'success'
    case 'CANCELLED':
      return 'neutral'
  }
}

export function matchingAttemptResultLabel(result: string): string {
  switch (result) {
    case 'MATCHED':
      return '매칭 성공'
    case 'NO_MATCH':
      return '매칭 실패'
    case 'SUGGESTED':
      return '제안'
    default:
      return result
  }
}

export function tradeEventLabel(code: string): string {
  const map: Record<string, string> = {
    TRADE_CREATED: '거래 생성',
    BUYER_REPORTED_PAYMENT: '구매자 입금 선언',
    BUYER_PAYMENT_TIMED_OUT: '입금 시간 초과',
    LATE_PAYMENT_ACKNOWLEDGED: '늦은 입금 인정',
    ADMIN_CONFIRMED_LATE_PAYMENT: '관리자 늦은 입금 확인',
    UNPAID_CONFIRMED: '미입금 확정',
    ADMIN_CONFIRMED_NON_PAYMENT: '관리자 미입금 확정',
    SELLER_CONFIRMED_PAYMENT: '판매자 입금 확인',
    SELLER_CONFIRMATION_TIMED_OUT: '판매자 확인 시간 초과',
    COIN_TRANSFER_STARTED: 'Coin 이전 시작',
    COIN_TRANSFER_COMPLETED: 'Coin 이전 완료',
    TRADE_COMPLETED: '거래 완료',
    TRADE_CANCELLED: '거래 취소',
    CANCELLATION_REQUESTED: '취소 요청',
    CANCELLATION_AGREED: '취소 합의',
    REFUND_REPORTED: '환불 신고',
    REFUND_CONFIRMED: '환불 확인',
    DISPUTE_OPENED: '분쟁 열림',
    ADMIN_OPENED_DISPUTE: '관리자 분쟁 접수',
  }
  return map[code] ?? code
}

export function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds}초`
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return rest === 0 ? `${minutes}분` : `${minutes}분 ${rest}초`
}

export function formatSplitRatio(bps: number): string {
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`
}
