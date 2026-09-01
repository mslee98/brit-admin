import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { auditLogsHttpApi } from '@/shared/api/audit-logs.http'
import { auditLogsMockApi } from '@/shared/api/audit-logs.mock'
import type { AuditLogSearchParams } from '@/shared/types/admin'

export type { AuditLogSearchParams }

const impl = () => (mockApiEnabled() ? auditLogsMockApi : auditLogsHttpApi)

export const auditLogsApi = {
  search: (params?: AuditLogSearchParams) => impl().search(params),
  getDetail: (auditLogId: string) => impl().getDetail(auditLogId),
}
