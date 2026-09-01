export function coinLedgerTypeLabel(type: string): string {
  switch (type) {
    case 'BRIT_PURCHASE_CONFIRMED':
      return 'Brit 구매'
    case 'ADMIN_CREDIT':
      return '관리자 지급'
    case 'ADMIN_DEBIT':
      return '관리자 차감'
    case 'SELL_ORDER_LOCKED':
      return '판매 주문 잠금'
    case 'SELL_ORDER_RELEASED':
      return '판매 주문 해제'
    case 'P2P_TRANSFER_OUT':
      return 'P2P 이전(출금)'
    case 'P2P_TRANSFER_IN':
      return 'P2P 이전(입금)'
    default:
      return type
  }
}

export function coinSourceTypeLabel(sourceType: string): string {
  switch (sourceType) {
    case 'BRIT_PURCHASE':
      return 'Brit 구매'
    case 'PARTNER_REDEEM':
      return '파트너 환전'
    case 'PARTNER_ADMIN_GRANT':
      return '파트너 지급'
    case 'P2P_PURCHASE':
      return 'P2P 구매'
    case 'ADMIN_ADJUSTMENT':
      return '관리자 보정'
    default:
      return sourceType
  }
}

export function coinLotStatusLabel(status: string): string {
  switch (status) {
    case 'AVAILABLE':
      return '사용 가능'
    case 'PARTIALLY_USED':
      return '일부 사용'
    case 'FULLY_CONSUMED':
      return '소진'
    default:
      return status
  }
}

export function coinLotStatusTone(
  status: string,
): 'success' | 'warning' | 'neutral' {
  switch (status) {
    case 'AVAILABLE':
      return 'success'
    case 'PARTIALLY_USED':
      return 'warning'
    default:
      return 'neutral'
  }
}
