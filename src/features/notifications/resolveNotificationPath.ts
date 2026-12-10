import type { NotificationListItem } from '@/shared/types/notification'

/**
 * Admin 알림 → 앱 내 경로.
 * actionPath가 Admin 상대 경로면 우선 사용하고, 없으면 eventType으로 매핑한다.
 */
export function resolveNotificationPath(
  item: NotificationListItem,
): string | null {
  const { eventType, referenceType, referenceId, actionPath } = item.event

  const fromAction = mapActionPath(actionPath)
  if (fromAction) return fromAction

  switch (eventType) {
    case 'USER_REGISTRATION_REQUESTED':
    case 'USER_REGISTRATION_SUBMITTED':
      if (referenceType === 'USER' && referenceId) {
        return `/users/approvals?review=${encodeURIComponent(referenceId)}`
      }
      return '/users/approvals'
    case 'BANK_ACCOUNT_CHANGE_REQUESTED':
      if (referenceType === 'USER' && referenceId) {
        return `/users/${encodeURIComponent(referenceId)}?tab=accountReview`
      }
      return '/users/bank-changes'
    case 'PARTNER_RECON_REQUIRED':
    case 'PARTNER_EXCHANGE_JOB_ABNORMAL': {
      const partnerId =
        typeof item.payload?.partnerId === 'string'
          ? item.payload.partnerId
          : null
      if (partnerId && referenceId) {
        return `/partners/${encodeURIComponent(partnerId)}/exchanges/${encodeURIComponent(referenceId)}/recon`
      }
      return '/partners/reconciliations'
    }
    case 'DISPUTE_OPENED':
    case 'DISPUTE_RESOLVED':
      if (referenceId) {
        return `/workbench?type=dispute&id=${encodeURIComponent(referenceId)}`
      }
      return '/workbench?type=dispute'
    default:
      break
  }

  if (referenceType === 'USER' && referenceId) {
    return `/users/approvals?review=${encodeURIComponent(referenceId)}`
  }

  return null
}

/** `/admin/...` 또는 Admin 앱 상대 경로를 라우터 경로로 정규화 */
function mapActionPath(actionPath: string | null): string | null {
  if (!actionPath || !actionPath.startsWith('/')) return null

  let path = actionPath
  if (path.startsWith('/admin/')) {
    path = path.slice('/admin'.length)
  }

  const approvalMatch = path.match(
    /^\/users\/([^/?]+)\/approval\/?$/,
  )
  if (approvalMatch) {
    return `/users/approvals?review=${encodeURIComponent(approvalMatch[1])}`
  }

  if (path === '/inbox' || path.startsWith('/inbox?')) {
    const q = path.includes('?') ? path.slice(path.indexOf('?') + 1) : ''
    const id = new URLSearchParams(q).get('id')
    return id
      ? `/workbench?type=dispute&id=${encodeURIComponent(id)}`
      : '/workbench?type=dispute'
  }

  // 이미 Admin 앱 경로 형태
  if (
    path.startsWith('/users') ||
    path.startsWith('/partners') ||
    path.startsWith('/workbench') ||
    path.startsWith('/trades') ||
    path.startsWith('/orders') ||
    path.startsWith('/coin-purchases')
  ) {
    return path
  }

  return null
}
