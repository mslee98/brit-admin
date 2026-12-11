import type { DashboardBucket } from '@/shared/types/dashboard'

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
