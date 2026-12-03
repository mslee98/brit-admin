/** open-redirect 방지: 앱 내부 상대 경로만 허용 */
export function safeReturnPath(raw: string | null | undefined): string | null {
  if (!raw) return null
  if (!raw.startsWith('/') || raw.startsWith('//')) return null
  return raw
}
