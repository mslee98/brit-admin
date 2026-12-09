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
    case 'PARTNER_CHARGE_DEBIT':
      return '업체 충전(출금)'
    case 'PARTNER_CHARGE_LOCKED':
      return '업체 충전 잠금'
    case 'PARTNER_CHARGE_RELEASED':
      return '업체 충전 해제'
    case 'PARTNER_REDEEM_CREDIT':
      return '업체 환전(입금)'
    default:
      return type
  }
}

/** 잠금·해제는 소비가 아니므로 내역에서 시각적으로 구분 */
export function isCoinLockLedgerType(type: string): boolean {
  return (
    type === 'SELL_ORDER_LOCKED' ||
    type === 'SELL_ORDER_RELEASED' ||
    type === 'PARTNER_CHARGE_LOCKED' ||
    type === 'PARTNER_CHARGE_RELEASED'
  )
}

export function coinBalanceTypeLabel(
  balanceType: 'SELLABLE' | 'NON_SELLABLE' | string,
): string {
  if (balanceType === 'SELLABLE') return '판매 가능'
  if (balanceType === 'NON_SELLABLE') return '판매 불가'
  return balanceType
}

export function coinReferenceLabel(reference?: {
  type: string
  id: string | null
}): string {
  if (!reference?.id) return '—'
  const prefix =
    reference.type === 'TRADE'
      ? 'TR'
      : reference.type === 'EXCHANGE'
        ? 'EX'
        : reference.type === 'ORDER'
          ? 'OR'
          : reference.type === 'LOT'
            ? 'LOT'
            : reference.type.slice(0, 2).toUpperCase()
  return `${prefix}-${reference.id.slice(0, 8)}…`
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
