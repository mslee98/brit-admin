/**
 * 증감 계산 — 직전 값 대비 %.
 * 직전이 없거나(누적) 0이면 null → 화면에서 '—'. 0%와 구분한다.
 */
export type DeltaDirection = 'up' | 'down' | 'flat'

export type Delta = {
  direction: DeltaDirection
  /** "12%" — 부호 없이, 방향은 화살표로 */
  text: string
}

function toNumber(value: string | number | null | undefined): number | null {
  if (value == null || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}

export function computeDelta(
  value: string | number | null | undefined,
  previous: string | number | null | undefined,
): Delta | null {
  const current = toNumber(value)
  const before = toNumber(previous)
  if (current == null || before == null || before === 0) return null
  const ratio = ((current - before) / Math.abs(before)) * 100
  const rounded = Math.abs(ratio) < 10 ? Math.round(ratio * 10) / 10 : Math.round(ratio)
  if (rounded === 0) return { direction: 'flat', text: '0%' }
  return {
    direction: rounded > 0 ? 'up' : 'down',
    text: `${Math.abs(rounded)}%`,
  }
}
