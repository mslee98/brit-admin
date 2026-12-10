/** 입금 입력 검증 — brit-api `partner-settlement-request.dto.ts`와 같은 규칙 */

export const KRW_AMOUNT_PATTERN = /^[1-9]\d{0,17}$/
export const USDT_AMOUNT_PATTERN = /^(0|[1-9]\d{0,31})(\.\d{1,6})?$/
export const EXCHANGE_RATE_PATTERN = /^(0|[1-9]\d{0,13})(\.\d{1,4})?$/
export const TX_HASH_PATTERN = /^(0x)?[0-9a-fA-F]{32,100}$/

/** 증빙: jpeg/png/webp/pdf, 파일당 10MB, 한 번에 5개 */
export const SETTLEMENT_EVIDENCE_ACCEPT =
  'image/jpeg,image/png,image/webp,application/pdf'
export const SETTLEMENT_EVIDENCE_MAX_BYTES = 10 * 1024 * 1024
export const SETTLEMENT_EVIDENCE_MAX_FILES = 5

export function evidenceError(files: File[]): string | null {
  if (files.length > SETTLEMENT_EVIDENCE_MAX_FILES) {
    return `한 번에 ${SETTLEMENT_EVIDENCE_MAX_FILES}개까지 올릴 수 있어요.`
  }
  const allowed = SETTLEMENT_EVIDENCE_ACCEPT.split(',')
  if (files.some((f) => !allowed.includes(f.type))) {
    return '이미지(JPG·PNG·WEBP)나 PDF만 올릴 수 있어요.'
  }
  if (files.some((f) => f.size > SETTLEMENT_EVIDENCE_MAX_BYTES)) {
    return '파일 하나는 10MB 이하여야 해요.'
  }
  return null
}

function scaled(value: string, digits: number): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole + fraction.padEnd(digits, '0').slice(0, digits))
}

/** 서버와 같은 원화 인정액: FLOOR(수량 × 환율). 입력이 형식에 안 맞으면 null */
export function usdtToKrw(assetAmount: string, exchangeRate: string): string | null {
  if (
    !USDT_AMOUNT_PATTERN.test(assetAmount) ||
    !EXCHANGE_RATE_PATTERN.test(exchangeRate)
  ) {
    return null
  }
  return (
    (scaled(assetAmount, 6) * scaled(exchangeRate, 4)) /
    10_000_000_000n
  ).toString()
}

/** 0 이상 정수 문자열 */
export function isNonNegativeInt(value: string): boolean {
  return /^\d{1,9}$/.test(value)
}
