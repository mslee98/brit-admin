export function delay(ms = 200): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 휴대전화 번호를 전부 보여준다 (운영 확인용, 가리지 않음).
 * +821012345678 → 010-1234-5678. 형식을 모르면 받은 값 그대로.
 */
export function formatPhone(phoneE164: string | null | undefined): string {
  if (!phoneE164) return '—'
  const digits = phoneE164.replace(/\D/g, '')
  const local = digits.startsWith('82') ? `0${digits.slice(2)}` : digits
  if (/^01\d{8,9}$/.test(local)) {
    return local.length === 11
      ? `${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`
      : `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`
  }
  return phoneE164
}

/**
 * 관리자 화면 계좌번호 — 전체 번호를 보여준다. 예전 응답(전체 번호 없음)이면 가린 값으로 대신한다.
 */
/** 주민등록번호 — 관리자 API의 전체 값, 없으면(구버전 응답) 마스킹 값 */
export function formatResidentNumber(
  identity:
    | {
        residentRegistrationNumber?: string | null
        residentRegistrationNumberMasked?: string | null
      }
    | null
    | undefined,
): string {
  return (
    identity?.residentRegistrationNumber ||
    identity?.residentRegistrationNumberMasked ||
    '—'
  )
}

export function formatAccountNumber(
  account:
    | { accountNumber?: string | null; accountNumberMasked?: string | null }
    | null
    | undefined,
): string {
  return account?.accountNumber || account?.accountNumberMasked || '—'
}

export function formatCoinAmount(amount: string | number | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const raw = String(amount)
  if (!/^-?\d+$/.test(raw)) return raw
  return BigInt(raw).toLocaleString('ko-KR')
}

/** 짧은 수 표기 (차트 축·좁은 칸) — 1만 이상 "4.1만", 1억 이상 "1.2억" */
/** "41,150원" — bigint 문자열 그대로 자릿수만. Coin 금액도 원으로 적는다 (D-8: 1 Coin = 1원) */
export function formatWon(amount: string | number | null | undefined): string {
  const text = formatCoinAmount(amount)
  return text === '—' ? text : `${text}원`
}

/** "128건" */
export function formatCount(count: number | null | undefined): string {
  return count == null ? '—' : `${count.toLocaleString('ko-KR')}건`
}

export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 100_000_000) return `${+(value / 100_000_000).toFixed(1)}억`
  if (abs >= 10_000) return `${+(value / 10_000).toFixed(1)}만`
  return value.toLocaleString('ko-KR')
}

/**
 * 목록·패널 공통 시각 표기: `2026.12.08 16:24` (24시간, 로컬 시간).
 * 날짜와 시각 사이는 줄바꿈 없는 공백이라 좁은 표 칸에서도 한 덩어리로 보인다.
 */
export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}\u00a0${p(d.getHours())}:${p(d.getMinutes())}`
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}
