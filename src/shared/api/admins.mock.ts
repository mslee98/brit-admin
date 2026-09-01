import type { PageResult } from '@/shared/api/types'
import type {
  AdminDetail,
  AdminListItem,
  AdminSearchParams,
  RegisterAdminBody,
  RevokeAdminRoleBody,
  RevokeAdminSessionsResult,
  UpdateAdminPermissionsBody,
  UpdateAdminProfileBody,
} from '@/shared/types/admin'

const now = () => new Date().toISOString()

const mockAdmins: AdminListItem[] = [
  {
    id: 'admin-1',
    loginId: 'sysadmin',
    name: '시스템관리자',
    roles: ['SYS_ADMIN'],
    adminLevel: 3,
    isLeader: true,
    isActive: true,
    canViewRevenue: true,
    canViewFullIdentity: true,
    lastLoginAt: now(),
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'admin-2',
    loginId: 'opsleader',
    name: '운영 리더',
    roles: ['ADMIN'],
    adminLevel: 2,
    isLeader: true,
    isActive: true,
    canViewRevenue: false,
    canViewFullIdentity: false,
    lastLoginAt: '2026-08-15T10:00:00.000Z',
    createdAt: '2026-03-01T00:00:00.000Z',
  },
  {
    id: 'admin-3',
    loginId: 'opsstaff',
    name: '운영 담당',
    roles: ['ADMIN'],
    adminLevel: 1,
    isLeader: false,
    isActive: false,
    canViewRevenue: false,
    canViewFullIdentity: false,
    lastLoginAt: '2026-08-01T08:00:00.000Z',
    createdAt: '2026-04-01T00:00:00.000Z',
  },
]

const details = new Map<string, AdminDetail>(
  mockAdmins.map((item) => [
    item.id,
    {
      id: item.id,
      loginId: item.loginId,
      name: item.name,
      status: 'ACTIVE',
      roles: item.roles,
      adminProfile: {
        adminLevel: item.adminLevel,
        isLeader: item.isLeader,
        canViewRevenue: item.canViewRevenue,
        canViewFullIdentity: item.canViewFullIdentity,
        isActive: item.isActive,
      },
      activeSessionCount: item.isActive ? 2 : 0,
      lastLoginAt: item.lastLoginAt,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    },
  ]),
)

function delay<T>(value: T, ms = 120): Promise<T> {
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

export const adminsMockApi = {
  async search(params: AdminSearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    let rows = [...mockAdmins]
    const keyword = params.keyword?.trim().toLowerCase()
    if (keyword) {
      rows = rows.filter(
        (row) =>
          row.loginId.toLowerCase().includes(keyword) ||
          (row.name ?? '').toLowerCase().includes(keyword),
      )
    }
    if (params.role && params.role !== 'ALL') {
      rows = rows.filter((row) => row.roles.includes(params.role as never))
    }
    if (params.adminLevel !== undefined && params.adminLevel !== 'ALL') {
      rows = rows.filter((row) => row.adminLevel === params.adminLevel)
    }
    if (params.isLeader !== undefined && params.isLeader !== 'ALL') {
      rows = rows.filter((row) => row.isLeader === params.isLeader)
    }
    if (params.isActive !== undefined && params.isActive !== 'ALL') {
      rows = rows.filter((row) => row.isActive === params.isActive)
    }
    return delay(pageResult(rows, page, size))
  },

  async getDetail(adminId: string) {
    const detail = details.get(adminId)
    if (!detail) throw new Error('ADMIN_NOT_FOUND')
    return delay(detail)
  },

  async register(body: RegisterAdminBody) {
    const id = body.userId
    const item: AdminListItem = {
      id,
      loginId: `user-${id.slice(0, 6)}`,
      name: '신규 관리자',
      roles: [body.role],
      adminLevel: body.adminLevel,
      isLeader: body.isLeader,
      isActive: true,
      canViewRevenue: body.canViewRevenue,
      canViewFullIdentity: body.canViewFullIdentity,
      lastLoginAt: null,
      createdAt: now(),
    }
    mockAdmins.unshift(item)
    details.set(id, {
      id,
      loginId: item.loginId,
      name: item.name,
      status: 'ACTIVE',
      roles: item.roles,
      adminProfile: {
        adminLevel: item.adminLevel,
        isLeader: item.isLeader,
        canViewRevenue: item.canViewRevenue,
        canViewFullIdentity: item.canViewFullIdentity,
        isActive: true,
      },
      activeSessionCount: 0,
      lastLoginAt: null,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    })
    return delay({ id })
  },

  async updateProfile(adminId: string, body: UpdateAdminProfileBody) {
    const detail = details.get(adminId)
    const list = mockAdmins.find((a) => a.id === adminId)
    if (!detail || !list) throw new Error('ADMIN_NOT_FOUND')
    if (body.adminLevel !== undefined) {
      detail.adminProfile.adminLevel = body.adminLevel
      list.adminLevel = body.adminLevel
    }
    if (body.isLeader !== undefined) {
      detail.adminProfile.isLeader = body.isLeader
      list.isLeader = body.isLeader
    }
    detail.updatedAt = now()
    return delay(undefined)
  },

  async updatePermissions(
    adminId: string,
    body: UpdateAdminPermissionsBody,
  ) {
    const detail = details.get(adminId)
    const list = mockAdmins.find((a) => a.id === adminId)
    if (!detail || !list) throw new Error('ADMIN_NOT_FOUND')
    detail.adminProfile.canViewRevenue = body.canViewRevenue
    detail.adminProfile.canViewFullIdentity = body.canViewFullIdentity
    list.canViewRevenue = body.canViewRevenue
    list.canViewFullIdentity = body.canViewFullIdentity
    detail.activeSessionCount = 0
    detail.updatedAt = now()
    return delay(undefined)
  },

  async activate(adminId: string, _reason: string) {
    const detail = details.get(adminId)
    const list = mockAdmins.find((a) => a.id === adminId)
    if (!detail || !list) throw new Error('ADMIN_NOT_FOUND')
    detail.adminProfile.isActive = true
    list.isActive = true
    detail.updatedAt = now()
    return delay(undefined)
  },

  async deactivate(adminId: string, _reason: string) {
    const detail = details.get(adminId)
    const list = mockAdmins.find((a) => a.id === adminId)
    if (!detail || !list) throw new Error('ADMIN_NOT_FOUND')
    detail.adminProfile.isActive = false
    list.isActive = false
    detail.activeSessionCount = 0
    detail.updatedAt = now()
    return delay(undefined)
  },

  async revokeRole(adminId: string, body: RevokeAdminRoleBody) {
    const detail = details.get(adminId)
    const list = mockAdmins.find((a) => a.id === adminId)
    if (!detail || !list) throw new Error('ADMIN_NOT_FOUND')
    detail.roles = detail.roles.filter((r) => r !== body.role)
    list.roles = list.roles.filter((r) => r !== body.role)
    detail.adminProfile.isActive = false
    list.isActive = false
    detail.activeSessionCount = 0
    detail.updatedAt = now()
    return delay(undefined)
  },

  async revokeSessions(
    adminId: string,
    _reason: string,
  ): Promise<RevokeAdminSessionsResult> {
    const detail = details.get(adminId)
    if (!detail) throw new Error('ADMIN_NOT_FOUND')
    const count = detail.activeSessionCount
    detail.activeSessionCount = 0
    return delay({ revokedSessionCount: count })
  },
}
