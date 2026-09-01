export function formatOpsNumber(
  value: number | string | undefined | null,
  unit: string,
  markSample = false,
): string {
  if (value == null || value === '') return '—'
  const numeric =
    typeof value === 'number' ? value : Number(/^-?\d+$/.test(value) ? value : NaN)
  const display = Number.isFinite(numeric)
    ? numeric.toLocaleString('ko-KR')
    : String(value)
  const base = `${display} ${unit}`
  return markSample ? `${base} (샘플)` : base
}

export function formatOpsCount(
  value: number | undefined | null,
  unit: string,
  markSample = false,
): string {
  if (value == null) return '—'
  const base = `${value.toLocaleString('ko-KR')}${unit}`
  return markSample ? `${base} (샘플)` : base
}

export function formatCompactCoin(value: number | string): string {
  const n = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(n)) return String(value)
  if (n >= 10_000) {
    const k = Math.round(n / 1000)
    return `${k.toLocaleString('ko-KR')}K`
  }
  return n.toLocaleString('ko-KR')
}

export function formatCompletionRate(
  completed: number | undefined,
  lifetime: number | undefined,
): string {
  if (completed == null || lifetime == null || lifetime <= 0) return '—'
  const rate = Math.round((completed / lifetime) * 100)
  return `완료율 ${rate}%`
}

export function shortUserId(id: string): string {
  if (id.length <= 12) return id
  return `${id.slice(0, 8)}…`
}
