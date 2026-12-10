import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AssignPartnerMemberBody,
  CreateOpsNoteBody,
  CreatePartnerBody,
  CreatePartnerClientBody,
  CreatePartnerFeePolicyBody,
  Partner,
  PartnerClient,
  PartnerClientIssued,
  PartnerClientUpdated,
  PartnerWebhookRetryResult,
  PartnerWebhookTestResult,
  PartnerClientInFlight,
  PartnerDashboard,
  PartnerExchangeListItem,
  PartnerExchangeSearchParams,
  PartnerFeeAccrualListItem,
  PartnerFeeAccrualSearchParams,
  PartnerFeePolicy,
  PartnerMember,
  PartnerSearchParams,
  PartnerWallet,
  ReconActionBody,
  ReconciliationDetail,
  ReconciliationMetrics,
  ReconciliationOpsNote,
  ReconciliationQueueItem,
  ReconciliationSearchParams,
  UpdatePartnerBody,
  UpdatePartnerClientBody,
  UpdatePartnerCreditLimitBody,
  UpdatePartnerMemberBody,
} from '@/shared/types/partner'
import type { AdminUserPartnerLink } from '@/shared/types/user'

function buildQuery(params: PartnerSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.keyword?.trim()) sp.set('keyword', params.keyword.trim())
  if (params.status && params.status !== 'ALL') {
    sp.set('status', params.status)
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

function buildReconQuery(params: ReconciliationSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.partnerId) sp.set('partnerId', params.partnerId)
  if (params.includeStale !== undefined) {
    sp.set('includeStale', String(params.includeStale))
  }
  if (params.olderThanMinutes) {
    sp.set('olderThanMinutes', String(params.olderThanMinutes))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

function buildExchangeQuery(params: PartnerExchangeSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.exchangeType && params.exchangeType !== 'ALL') {
    sp.set('exchangeType', params.exchangeType)
  }
  if (params.status && params.status !== 'ALL') {
    sp.set('status', params.status)
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

function buildFeeAccrualQuery(params: PartnerFeeAccrualSearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  if (params.exchangeType && params.exchangeType !== 'ALL') {
    sp.set('exchangeType', params.exchangeType)
  }
  if (params.status && params.status !== 'ALL') {
    sp.set('status', params.status)
  }
  if (params.from) sp.set('from', params.from)
  if (params.to) sp.set('to', params.to)
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const partnersHttpApi = {
  search(params: PartnerSearchParams = {}) {
    return httpRequest<PageResult<Partner>>(
      `/admin/partners${buildQuery(params)}`,
    )
  },

  getDetail(partnerId: string) {
    return httpRequest<Partner>(`/admin/partners/${partnerId}`)
  },

  getDashboard(partnerId: string) {
    return httpRequest<PartnerDashboard>(
      `/admin/partners/${partnerId}/dashboard`,
    )
  },

  getWallet(partnerId: string) {
    return httpRequest<PartnerWallet>(`/admin/partners/${partnerId}/wallet`)
  },

  updateCreditLimit(partnerId: string, body: UpdatePartnerCreditLimitBody) {
    return httpRequest<PartnerWallet>(
      `/admin/partners/${partnerId}/wallet/credit-limit`,
      {
        method: 'PATCH',
        body,
      },
    )
  },

  create(body: CreatePartnerBody) {
    return httpRequest<Partner>('/admin/partners', {
      method: 'POST',
      body,
    })
  },

  update(partnerId: string, body: UpdatePartnerBody) {
    return httpRequest<Partner>(`/admin/partners/${partnerId}`, {
      method: 'PATCH',
      body,
    })
  },

  suspend(partnerId: string, reason: string) {
    return httpRequest<void>(`/admin/partners/${partnerId}/suspend`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },

  resume(partnerId: string, reason: string) {
    return httpRequest<void>(`/admin/partners/${partnerId}/resume`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },

  terminate(partnerId: string, reason: string) {
    return httpRequest<void>(`/admin/partners/${partnerId}/terminate`, {
      method: 'POST',
      body: { reason },
      empty: true,
    })
  },

  listMembers(partnerId: string) {
    return httpRequest<PartnerMember[]>(
      `/admin/partners/${partnerId}/members`,
    )
  },

  listUserLinks(partnerId: string) {
    return httpRequest<AdminUserPartnerLink[]>(
      `/admin/partners/${partnerId}/user-links`,
    )
  },

  listExchanges(partnerId: string, params: PartnerExchangeSearchParams = {}) {
    return httpRequest<PageResult<PartnerExchangeListItem>>(
      `/admin/partners/${partnerId}/exchanges${buildExchangeQuery(params)}`,
    )
  },

  listFeeAccruals(
    partnerId: string,
    params: PartnerFeeAccrualSearchParams = {},
  ) {
    return httpRequest<PageResult<PartnerFeeAccrualListItem>>(
      `/admin/partners/${partnerId}/fee-accruals${buildFeeAccrualQuery(params)}`,
    )
  },

  assignMember(partnerId: string, body: AssignPartnerMemberBody) {
    return httpRequest<PartnerMember>(
      `/admin/partners/${partnerId}/members`,
      {
        method: 'POST',
        body,
      },
    )
  },

  reassignMember(partnerId: string, body: AssignPartnerMemberBody) {
    return httpRequest<PartnerMember>(
      `/admin/partners/${partnerId}/members/reassign`,
      {
        method: 'POST',
        body,
      },
    )
  },

  updateMember(
    partnerId: string,
    memberId: string,
    body: UpdatePartnerMemberBody,
  ) {
    return httpRequest<PartnerMember>(
      `/admin/partners/${partnerId}/members/${memberId}`,
      {
        method: 'PATCH',
        body,
      },
    )
  },

  removeMember(partnerId: string, memberId: string, reason: string) {
    return httpRequest<void>(
      `/admin/partners/${partnerId}/members/${memberId}/remove`,
      {
        method: 'POST',
        body: { reason },
        empty: true,
      },
    )
  },

  listClients(partnerId: string) {
    return httpRequest<PartnerClient[]>(
      `/admin/partners/${partnerId}/clients`,
    )
  },

  createClient(partnerId: string, body: CreatePartnerClientBody) {
    return httpRequest<PartnerClientIssued>(
      `/admin/partners/${partnerId}/clients`,
      {
        method: 'POST',
        body,
      },
    )
  },

  updateClient(
    partnerId: string,
    partnerClientId: string,
    body: UpdatePartnerClientBody,
  ) {
    return httpRequest<PartnerClientUpdated>(
      `/admin/partners/${partnerId}/clients/${partnerClientId}`,
      {
        method: 'PATCH',
        body,
      },
    )
  },

  getClientInFlight(partnerId: string, partnerClientId: string) {
    return httpRequest<PartnerClientInFlight>(
      `/admin/partners/${partnerId}/clients/${partnerClientId}/in-flight`,
    )
  },

  testClientWebhook(partnerId: string, partnerClientId: string) {
    return httpRequest<PartnerWebhookTestResult>(
      `/admin/partners/${partnerId}/clients/${partnerClientId}/webhook-test`,
      { method: 'POST' },
    )
  },

  rotateClientSecret(
    partnerId: string,
    partnerClientId: string,
    reason: string,
  ) {
    return httpRequest<PartnerClientIssued>(
      `/admin/partners/${partnerId}/clients/${partnerClientId}/rotate-secret`,
      {
        method: 'POST',
        body: { reason },
      },
    )
  },

  revokeClient(partnerId: string, partnerClientId: string, reason: string) {
    return httpRequest<void>(
      `/admin/partners/${partnerId}/clients/${partnerClientId}/revoke`,
      {
        method: 'POST',
        body: { reason },
        empty: true,
      },
    )
  },

  listFeePolicies(partnerId: string) {
    return httpRequest<PartnerFeePolicy[]>(
      `/admin/partners/${partnerId}/fee-policies`,
    )
  },

  createFeePolicy(partnerId: string, body: CreatePartnerFeePolicyBody) {
    return httpRequest<PartnerFeePolicy>(
      `/admin/partners/${partnerId}/fee-policies`,
      {
        method: 'POST',
        body,
      },
    )
  },

  deactivateFeePolicy(partnerId: string, policyId: string, reason: string) {
    return httpRequest<PartnerFeePolicy>(
      `/admin/partners/${partnerId}/fee-policies/${policyId}/deactivate`,
      {
        method: 'POST',
        body: { reason },
      },
    )
  },

  listReconciliations(params: ReconciliationSearchParams = {}) {
    return httpRequest<PageResult<ReconciliationQueueItem>>(
      `/admin/partners/reconciliations${buildReconQuery(params)}`,
    )
  },

  getReconMetrics() {
    return httpRequest<ReconciliationMetrics>(
      '/admin/partners/reconciliations/metrics',
    )
  },

  getReconDetail(partnerId: string, exchangeId: string) {
    return httpRequest<ReconciliationDetail>(
      `/admin/partners/${partnerId}/exchanges/${exchangeId}/recon`,
    )
  },

  syncExchange(partnerId: string, exchangeId: string, body: ReconActionBody = {}) {
    return httpRequest<unknown>(
      `/admin/partners/${partnerId}/exchanges/${exchangeId}/sync-partner-result`,
      { method: 'POST', body },
    )
  },

  settleExchange(
    partnerId: string,
    exchangeId: string,
    body: ReconActionBody = {},
  ) {
    return httpRequest<unknown>(
      `/admin/partners/${partnerId}/exchanges/${exchangeId}/settle`,
      { method: 'POST', body },
    )
  },

  addOpsNote(
    partnerId: string,
    exchangeId: string,
    body: CreateOpsNoteBody,
  ) {
    return httpRequest<ReconciliationOpsNote>(
      `/admin/partners/${partnerId}/exchanges/${exchangeId}/ops-notes`,
      { method: 'POST', body },
    )
  },

  retryWebhook(
    partnerId: string,
    deliveryId: string,
    body: ReconActionBody = {},
  ) {
    return httpRequest<PartnerWebhookRetryResult>(
      `/admin/partners/${partnerId}/webhook-deliveries/${deliveryId}/retry`,
      { method: 'POST', body },
    )
  },
}
