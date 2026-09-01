export function delay(ms = 200): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function maskPhone(phoneE164: string): string {
  // +821012345678 → +82-10-****-5678
  const digits = phoneE164.replace(/\D/g, '')
  if (digits.length < 8) return phoneE164
  const last4 = digits.slice(-4)
  return `+${digits.slice(0, 2)}-****-****-${last4}`
}

export function formatCoinAmount(amount: string | number | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const raw = String(amount)
  if (!/^-?\d+$/.test(raw)) return raw
  return BigInt(raw).toLocaleString('ko-KR')
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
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
