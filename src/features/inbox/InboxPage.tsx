import { Navigate, useSearchParams } from 'react-router-dom'

/** 구 URL 호환 — `/workbench?type=dispute`로 통일 */
export function InboxPage() {
  const [searchParams] = useSearchParams()
  const id = searchParams.get('id')
  const params = new URLSearchParams()
  params.set('type', 'dispute')
  if (id) params.set('id', id)
  return <Navigate to={`/workbench?${params.toString()}`} replace />
}
