import { formatCoinAmount } from '@/shared/lib/utils'
import type { DashboardBucket } from '@/shared/types/dashboard'

/** "41,150원" — bigint 문자열 그대로 자릿수만 */
export function formatWon(amount: string | number | null | undefined): string {
  const text = formatCoinAmount(amount)
  return text === '—' ? text : `${text}원`
}

/** "128건" */
export function formatCount(count: number | null | undefined): string {
  return count == null ? '—' : `${count.toLocaleString('ko-KR')}건`
}

/** 추이 칸 키 → 축 글자: 일·주 "12.9", 월 "12월" (1월이면 "2027.1") */
export function bucketKeyLabel(bucket: DashboardBucket, key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  if (bucket === 'MONTH') return m === 1 ? `${y}.1` : `${m}월`
  return `${m}.${d}`
}

/** 지금부터 며칠 전 (올림 없이 내림) */
export function daysSince(iso: string, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000))
}

/** "3,840,000 Coin" */
export function formatCoin(amount: string | number | null | undefined): string {
  const text = formatCoinAmount(amount)
  return text === '—' ? text : `${text} Coin`
}
