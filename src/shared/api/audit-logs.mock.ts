import type { PageResult } from '@/shared/api/types'
import type {
  AuditLogDetail,
  AuditLogListItem,
  AuditLogSearchParams,
} from '@/shared/types/admin'

const logs: AuditLogDetail[] = [
  {
    id: 'audit-1',
    actor: { userId: 'admin-1', loginId: 'sysadmin' },
    actionType: 'GRANT_ADMIN_ROLE',
    targetType: 'ADMIN_PROFILE',
    targetId: 'admin-2',
    reason: '운영 리더 등록',
    ipAddress: '127.0.0.1',
    createdAt: '2026-03-01T00:00:00.000Z',
    beforeData: null,
    afterData: { role: 'ADMIN', adminLevel: 2, isLeader: true },
  },
  {
    id: 'audit-2',
    actor: { userId: 'admin-1', loginId: 'sysadmin' },
    actionType: 'CHANGE_ADMIN_PERMISSION',
    targetType: 'ADMIN_PROFILE',
    targetId: 'admin-2',
    reason: '정산 조회 권한 부여',
    ipAddress: '127.0.0.1',
    createdAt: '2026-06-01T00:00:00.000Z',
    beforeData: { canViewRevenue: false, canViewFullIdentity: false },
    afterData: { canViewRevenue: true, canViewFullIdentity: false },
  },
  {
    id: 'audit-3',
    actor: { userId: 'admin-2', loginId: 'opsleader' },
    actionType: 'DEACTIVATE_ADMIN',
    targetType: 'ADMIN_PROFILE',
    targetId: 'admin-3',
    reason: '업무 중지',
    ipAddress: '10.0.0.2',
    createdAt: '2026-08-01T00:00:00.000Z',
    beforeData: { isActive: true },
    afterData: { isActive: false },
  },
]

function delay<T>(value: T, ms = 100): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function pageResult<T>(items: T[], page: number, size: number): PageResult<T> {
  const start = (page - 1) * size
  const slice = items.slice(start, start + size)
  return {
    items: slice,
    pagination: {
      page,
      size,
      totalItems: items.length,
      totalPages: Math.max(1, Math.ceil(items.length / size)),
    },
  }
}

export const auditLogsMockApi = {
  async search(params: AuditLogSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    let rows = [...logs]
    if (params.actorUserId) {
      rows = rows.filter((row) => row.actor.userId === params.actorUserId)
    }
    if (params.targetType) {
      rows = rows.filter((row) => row.targetType === params.targetType)
    }
    if (params.targetId) {
      rows = rows.filter((row) => row.targetId === params.targetId)
    }
    if (params.actionType) {
      rows = rows.filter((row) => row.actionType === params.actionType)
    }
    const items: AuditLogListItem[] = rows.map(
      ({ beforeData: _b, afterData: _a, ...rest }) => rest,
    )
    return delay(pageResult(items, page, size))
  },

  async getDetail(auditLogId: string) {
    const row = logs.find((log) => log.id === auditLogId)
    if (!row) throw new Error('AUDIT_LOG_NOT_FOUND')
    return delay(row)
  },
}
