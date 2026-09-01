import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { adminsHttpApi } from '@/shared/api/admins.http'
import { adminsMockApi } from '@/shared/api/admins.mock'
import type {
  AdminSearchParams,
  RegisterAdminBody,
  RevokeAdminRoleBody,
  UpdateAdminPermissionsBody,
  UpdateAdminProfileBody,
} from '@/shared/types/admin'

export type { AdminSearchParams }

const impl = () => (mockApiEnabled() ? adminsMockApi : adminsHttpApi)

export const adminsApi = {
  search: (params?: AdminSearchParams) => impl().search(params),
  getDetail: (adminId: string) => impl().getDetail(adminId),
  register: (body: RegisterAdminBody) => impl().register(body),
  updateProfile: (adminId: string, body: UpdateAdminProfileBody) =>
    impl().updateProfile(adminId, body),
  updatePermissions: (adminId: string, body: UpdateAdminPermissionsBody) =>
    impl().updatePermissions(adminId, body),
  activate: (adminId: string, reason: string) =>
    impl().activate(adminId, reason),
  deactivate: (adminId: string, reason: string) =>
    impl().deactivate(adminId, reason),
  revokeRole: (adminId: string, body: RevokeAdminRoleBody) =>
    impl().revokeRole(adminId, body),
  revokeSessions: (adminId: string, reason: string) =>
    impl().revokeSessions(adminId, reason),
}
