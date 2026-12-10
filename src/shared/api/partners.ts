import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { partnersHttpApi } from '@/shared/api/partners.http'
import { partnersMockApi } from '@/shared/api/partners.mock'
import type {
  AssignPartnerMemberBody,
  CreateOpsNoteBody,
  CreatePartnerBody,
  CreatePartnerClientBody,
  CreatePartnerFeePolicyBody,
  PartnerExchangeSearchParams,
  PartnerFeeAccrualSearchParams,
  PartnerSearchParams,
  ReconActionBody,
  ReconciliationSearchParams,
  UpdatePartnerBody,
  UpdatePartnerClientBody,
  UpdatePartnerCreditLimitBody,
  UpdatePartnerMemberBody,
} from '@/shared/types/partner'

export type { PartnerSearchParams, ReconciliationSearchParams }

const impl = () => (mockApiEnabled() ? partnersMockApi : partnersHttpApi)

export const partnersApi = {
  search: (params?: PartnerSearchParams) => impl().search(params),
  getDetail: (partnerId: string) => impl().getDetail(partnerId),
  getDashboard: (partnerId: string) => impl().getDashboard(partnerId),
  getWallet: (partnerId: string) => impl().getWallet(partnerId),
  updateCreditLimit: (partnerId: string, body: UpdatePartnerCreditLimitBody) =>
    impl().updateCreditLimit(partnerId, body),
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
  listUserLinks: (partnerId: string) => impl().listUserLinks(partnerId),
  listExchanges: (partnerId: string, params?: PartnerExchangeSearchParams) =>
    impl().listExchanges(partnerId, params),
  listFeeAccruals: (
    partnerId: string,
    params?: PartnerFeeAccrualSearchParams,
  ) => impl().listFeeAccruals(partnerId, params),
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
  getClientInFlight: (partnerId: string, partnerClientId: string) =>
    impl().getClientInFlight(partnerId, partnerClientId),
  testClientWebhook: (partnerId: string, partnerClientId: string) =>
    impl().testClientWebhook(partnerId, partnerClientId),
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
  listReconciliations: (params?: ReconciliationSearchParams) =>
    impl().listReconciliations(params),
  getReconMetrics: () => impl().getReconMetrics(),
  getReconDetail: (partnerId: string, exchangeId: string) =>
    impl().getReconDetail(partnerId, exchangeId),
  syncExchange: (
    partnerId: string,
    exchangeId: string,
    body?: ReconActionBody,
  ) => impl().syncExchange(partnerId, exchangeId, body),
  settleExchange: (
    partnerId: string,
    exchangeId: string,
    body?: ReconActionBody,
  ) => impl().settleExchange(partnerId, exchangeId, body),
  addOpsNote: (
    partnerId: string,
    exchangeId: string,
    body: CreateOpsNoteBody,
  ) => impl().addOpsNote(partnerId, exchangeId, body),
  retryWebhook: (
    partnerId: string,
    deliveryId: string,
    body?: ReconActionBody,
  ) => impl().retryWebhook(partnerId, deliveryId, body),
}
