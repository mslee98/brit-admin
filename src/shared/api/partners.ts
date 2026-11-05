import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { partnersHttpApi } from '@/shared/api/partners.http'
import { partnersMockApi } from '@/shared/api/partners.mock'
import type {
  AssignPartnerMemberBody,
  CreatePartnerBody,
  CreatePartnerClientBody,
  CreatePartnerFeePolicyBody,
  PartnerSearchParams,
  UpdatePartnerBody,
  UpdatePartnerClientBody,
  UpdatePartnerMemberBody,
} from '@/shared/types/partner'

export type { PartnerSearchParams }

const impl = () => (mockApiEnabled() ? partnersMockApi : partnersHttpApi)

export const partnersApi = {
  search: (params?: PartnerSearchParams) => impl().search(params),
  getDetail: (partnerId: string) => impl().getDetail(partnerId),
  getDashboard: (partnerId: string) => impl().getDashboard(partnerId),
  create: (body: CreatePartnerBody) => impl().create(body),
  update: (partnerId: string, body: UpdatePartnerBody) =>
    impl().update(partnerId, body),
  suspend: (partnerId: string, reason: string) =>
    impl().suspend(partnerId, reason),
  resume: (partnerId: string, reason: string) =>
    impl().resume(partnerId, reason),
  terminate: (partnerId: string, reason: string) =>
    impl().terminate(partnerId, reason),
  listMembers: (partnerId: string) => impl().listMembers(partnerId),
  assignMember: (partnerId: string, body: AssignPartnerMemberBody) =>
    impl().assignMember(partnerId, body),
  reassignMember: (partnerId: string, body: AssignPartnerMemberBody) =>
    impl().reassignMember(partnerId, body),
  updateMember: (
    partnerId: string,
    memberId: string,
    body: UpdatePartnerMemberBody,
  ) => impl().updateMember(partnerId, memberId, body),
  removeMember: (partnerId: string, memberId: string, reason: string) =>
    impl().removeMember(partnerId, memberId, reason),
  listClients: (partnerId: string) => impl().listClients(partnerId),
  createClient: (partnerId: string, body: CreatePartnerClientBody) =>
    impl().createClient(partnerId, body),
  updateClient: (
    partnerId: string,
    partnerClientId: string,
    body: UpdatePartnerClientBody,
  ) => impl().updateClient(partnerId, partnerClientId, body),
  rotateClientSecret: (
    partnerId: string,
    partnerClientId: string,
    reason: string,
  ) => impl().rotateClientSecret(partnerId, partnerClientId, reason),
  revokeClient: (
    partnerId: string,
    partnerClientId: string,
    reason: string,
  ) => impl().revokeClient(partnerId, partnerClientId, reason),
  listFeePolicies: (partnerId: string) => impl().listFeePolicies(partnerId),
  createFeePolicy: (partnerId: string, body: CreatePartnerFeePolicyBody) =>
    impl().createFeePolicy(partnerId, body),
  deactivateFeePolicy: (
    partnerId: string,
    policyId: string,
    reason: string,
  ) => impl().deactivateFeePolicy(partnerId, policyId, reason),
}
