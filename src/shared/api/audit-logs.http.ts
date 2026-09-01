import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AuditLogDetail,
  AuditLogListItem,
  AuditLogSearchParams,
} from '@/shared/types/admin'

function buildQuery(params: AuditLogSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.actorUserId) sp.set('actorUserId', params.actorUserId)
  if (params.actionType) sp.set('actionType', params.actionType)
  if (params.targetType) sp.set('targetType', params.targetType)
  if (params.targetId) sp.set('targetId', params.targetId)
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const auditLogsHttpApi = {
  search(params: AuditLogSearchParams = {}) {
    return httpRequest<PageResult<AuditLogListItem>>(
      `/admin/audit-logs${buildQuery(params)}`,
    )
  },

  getDetail(auditLogId: string) {
    return httpRequest<AuditLogDetail>(`/admin/audit-logs/${auditLogId}`)
  },
}
