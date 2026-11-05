import type { PageResult } from '@/shared/api/types'
import { ApiError } from '@/shared/api/types'
import { delay } from '@/shared/lib/utils'
import type {
  AssignPartnerMemberBody,
  CreatePartnerBody,
  CreatePartnerClientBody,
  CreatePartnerFeePolicyBody,
  Partner,
  PartnerClient,
  PartnerClientIssued,
  PartnerDashboard,
  PartnerFeePolicy,
  PartnerMember,
  PartnerSearchParams,
  UpdatePartnerBody,
  UpdatePartnerClientBody,
  UpdatePartnerMemberBody,
} from '@/shared/types/partner'

let partners: Partner[] = []
let members: PartnerMember[] = []
let clients: PartnerClient[] = []
let feePolicies: PartnerFeePolicy[] = []

function now() {
  return new Date().toISOString()
}

function pageOf<T>(items: T[], page = 1, size = 20): PageResult<T> {
  const start = (page - 1) * size
  const slice = items.slice(start, start + size)
  return {
    items: slice,
    pagination: {
      page,
      size,
      totalItems: items.length,
      totalPages: Math.ceil(items.length / size) || 0,
    },
  }
}

export const partnersMockApi = {
  async search(params: PartnerSearchParams = {}) {
    await delay()
    let rows = [...partners]
    const keyword = params.keyword?.trim().toLowerCase()
    if (keyword) {
      rows = rows.filter((p) =>
        [
          p.code,
          p.name,
          p.contactName,
          p.contactPhone,
          p.contactEmail,
          p.contactTelegram ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(keyword),
      )
    }
    if (params.status && params.status !== 'ALL') {
      rows = rows.filter((p) => p.status === params.status)
    }
    rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return pageOf(rows, params.page, params.size)
  },

  async getDetail(partnerId: string) {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError(404, 'PARTNER_NOT_FOUND', '업체를 찾을 수 없어요.')
    }
    return partner
  },

  async getDashboard(partnerId: string): Promise<PartnerDashboard> {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError(404, 'PARTNER_NOT_FOUND', '업체를 찾을 수 없어요.')
    }
    const activePolicy = feePolicies.find(
      (p) => p.partnerId === partnerId && p.isActive,
    )
    return {
      partnerId: partner.id,
      partnerCode: partner.code,
      partnerName: partner.name,
      partnerStatus: partner.status,
      todayFeeAmount: '0',
      cumulativeFeeAmount: '0',
      accruedFeeAmount: '0',
      todayChargeCount: 0,
      todayRedeemCount: 0,
      todayChargeAmount: '0',
      todayRedeemAmount: '0',
      activeFeePolicyId: activePolicy?.id ?? null,
      activeFeeRateBps: activePolicy?.feeRateBps ?? null,
    }
  },

  async create(body: CreatePartnerBody) {
    await delay()
    const code = body.code.trim().toUpperCase()
    if (partners.some((p) => p.code === code)) {
      throw new ApiError({
      statusCode: 409,
      code: 'PARTNER_CODE_DUPLICATE',
      message: '이미 사용 중인 업체 코드예요.',
    })
    }
    const created: Partner = {
      id: crypto.randomUUID(),
      code,
      name: body.name.trim(),
      status: 'ACTIVE',
      contactName: body.contactName.trim(),
      contactPhone: body.contactPhone.trim(),
      contactEmail: body.contactEmail.trim().toLowerCase(),
      contactTelegram: body.contactTelegram?.trim() || null,
      memo: body.memo?.trim() || null,
      createdAt: now(),
      updatedAt: now(),
    }
    partners = [created, ...partners]
    return created
  },

  async update(partnerId: string, body: UpdatePartnerBody) {
    await delay()
    const idx = partners.findIndex((p) => p.id === partnerId)
    if (idx < 0) {
      throw new ApiError(404, 'PARTNER_NOT_FOUND', '업체를 찾을 수 없어요.')
    }
    const current = partners[idx]
    const updated: Partner = {
      ...current,
      name: body.name?.trim() ?? current.name,
      contactName: body.contactName?.trim() ?? current.contactName,
      contactPhone: body.contactPhone?.trim() ?? current.contactPhone,
      contactEmail:
        body.contactEmail?.trim().toLowerCase() ?? current.contactEmail,
      contactTelegram:
        body.contactTelegram !== undefined
          ? body.contactTelegram?.trim() || null
          : current.contactTelegram,
      memo:
        body.memo !== undefined ? body.memo?.trim() || null : current.memo,
      updatedAt: now(),
    }
    partners = partners.map((p) => (p.id === partnerId ? updated : p))
    return updated
  },

  async suspend(partnerId: string, _reason: string) {
    await delay()
    partners = partners.map((p) =>
      p.id === partnerId && p.status === 'ACTIVE'
        ? { ...p, status: 'SUSPENDED', updatedAt: now() }
        : p,
    )
  },

  async resume(partnerId: string, _reason: string) {
    await delay()
    partners = partners.map((p) =>
      p.id === partnerId && p.status === 'SUSPENDED'
        ? { ...p, status: 'ACTIVE', updatedAt: now() }
        : p,
    )
  },

  async terminate(partnerId: string, _reason: string) {
    await delay()
    partners = partners.map((p) =>
      p.id === partnerId && p.status !== 'TERMINATED'
        ? { ...p, status: 'TERMINATED', updatedAt: now() }
        : p,
    )
  },

  async listMembers(partnerId: string) {
    await delay()
    return members
      .filter((m) => m.partnerId === partnerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async assignMember(partnerId: string, body: AssignPartnerMemberBody) {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError(404, 'PARTNER_NOT_FOUND', '업체를 찾을 수 없어요.')
    }
    if (partner.status === 'TERMINATED') {
      throw new ApiError({
      statusCode: 400,
      code: 'PARTNER_TERMINATED',
      message: '종료된 업체에는 담당자를 추가할 수 없어요.',
    })
    }
    const active = members.find(
      (m) => m.userId === body.userId && m.status === 'ACTIVE',
    )
    if (active) {
      if (active.partnerId === partnerId) {
        throw new ApiError({
      statusCode: 409,
      code: 'PARTNER_MEMBER_ALREADY_ON_PARTNER',
      message: '이미 이 업체에 소속된 사용자예요.',
    })
      }
      throw new ApiError({
      statusCode: 409,
      code: 'PARTNER_MEMBER_ALREADY_ASSIGNED',
      message: '이미 다른 업체에 소속된 사용자예요. 재배정을 이용해 주세요.',
    })
    }
    const created: PartnerMember = {
      id: crypto.randomUUID(),
      partnerId,
      userId: body.userId,
      loginId: body.userId.slice(0, 8),
      nickname: null,
      realName: null,
      role: body.role,
      status: 'ACTIVE',
      joinedAt: now(),
      removedAt: null,
      createdAt: now(),
      updatedAt: now(),
    }
    members = [created, ...members]
    return created
  },

  async reassignMember(partnerId: string, body: AssignPartnerMemberBody) {
    await delay()
    const active = members.find(
      (m) => m.userId === body.userId && m.status === 'ACTIVE',
    )
    if (!active) {
      throw new ApiError({
      statusCode: 400,
      code: 'PARTNER_MEMBER_NOT_ASSIGNED',
      message: '재배정할 활성 소속이 없어요.',
    })
    }
    members = members.map((m) =>
      m.id === active.id
        ? { ...m, status: 'REMOVED', removedAt: now(), updatedAt: now() }
        : m,
    )
    return this.assignMember(partnerId, body)
  },

  async updateMember(
    partnerId: string,
    memberId: string,
    body: UpdatePartnerMemberBody,
  ) {
    await delay()
    const idx = members.findIndex(
      (m) =>
        m.id === memberId &&
        m.partnerId === partnerId &&
        m.status === 'ACTIVE',
    )
    if (idx < 0) {
      throw new ApiError({
      statusCode: 404,
      code: 'PARTNER_MEMBER_NOT_FOUND',
      message: '업체 담당자를 찾을 수 없어요.',
    })
    }
    const updated = {
      ...members[idx],
      role: body.role,
      updatedAt: now(),
    }
    members = members.map((m) => (m.id === memberId ? updated : m))
    return updated
  },

  async removeMember(partnerId: string, memberId: string, _reason: string) {
    await delay()
    members = members.map((m) =>
      m.id === memberId && m.partnerId === partnerId && m.status === 'ACTIVE'
        ? {
            ...m,
            status: 'REMOVED',
            removedAt: now(),
            updatedAt: now(),
          }
        : m,
    )
  },

  async listClients(partnerId: string) {
    await delay()
    return clients
      .filter((c) => c.partnerId === partnerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async createClient(
    partnerId: string,
    body: CreatePartnerClientBody,
  ): Promise<PartnerClientIssued> {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_NOT_FOUND',
        message: '업체를 찾을 수 없어요.',
      })
    }
    if (partner.status === 'TERMINATED') {
      throw new ApiError({
        statusCode: 400,
        code: 'PARTNER_TERMINATED',
        message: '종료된 업체에는 Client를 발급할 수 없어요.',
      })
    }
    const env = body.environment === 'PRODUCTION' ? 'prod' : 'sandbox'
    const created: PartnerClient = {
      id: crypto.randomUUID(),
      partnerId,
      clientId: `${partner.code.toLowerCase()}_${env}_${crypto.randomUUID().slice(0, 8)}`,
      clientType: body.clientType,
      environment: body.environment,
      name: body.name.trim(),
      webhookUrl: body.webhookUrl?.trim() || null,
      status: 'ACTIVE',
      scopes: body.scopes,
      origins: body.origins ?? [],
      hasActiveApiSecret: body.clientType === 'SERVER',
      createdAt: now(),
      updatedAt: now(),
    }
    clients = [created, ...clients]
    return {
      ...created,
      apiSecretPlaintext:
        body.clientType === 'SERVER' ? `brt_mock_${crypto.randomUUID()}` : null,
    }
  },

  async updateClient(
    partnerId: string,
    partnerClientId: string,
    body: UpdatePartnerClientBody,
  ) {
    await delay()
    const idx = clients.findIndex(
      (c) => c.id === partnerClientId && c.partnerId === partnerId,
    )
    if (idx < 0) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_CLIENT_NOT_FOUND',
        message: '업체 Client를 찾을 수 없어요.',
      })
    }
    const current = clients[idx]
    const updated: PartnerClient = {
      ...current,
      name: body.name?.trim() ?? current.name,
      webhookUrl:
        body.webhookUrl !== undefined
          ? body.webhookUrl?.trim() || null
          : current.webhookUrl,
      scopes: body.scopes ?? current.scopes,
      origins: body.origins ?? current.origins,
      updatedAt: now(),
    }
    clients = clients.map((c) => (c.id === partnerClientId ? updated : c))
    return updated
  },

  async rotateClientSecret(
    partnerId: string,
    partnerClientId: string,
    _reason: string,
  ): Promise<PartnerClientIssued> {
    await delay()
    const client = clients.find(
      (c) => c.id === partnerClientId && c.partnerId === partnerId,
    )
    if (!client) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_CLIENT_NOT_FOUND',
        message: '업체 Client를 찾을 수 없어요.',
      })
    }
    if (client.clientType !== 'SERVER' || client.status !== 'ACTIVE') {
      throw new ApiError({
        statusCode: 400,
        code: 'PARTNER_CLIENT_SECRET_NOT_APPLICABLE',
        message: 'SERVER ACTIVE Client만 Secret을 회전할 수 있어요.',
      })
    }
    const updated = {
      ...client,
      hasActiveApiSecret: true,
      updatedAt: now(),
    }
    clients = clients.map((c) => (c.id === partnerClientId ? updated : c))
    return {
      ...updated,
      apiSecretPlaintext: `brt_mock_${crypto.randomUUID()}`,
    }
  },

  async revokeClient(
    partnerId: string,
    partnerClientId: string,
    _reason: string,
  ) {
    await delay()
    clients = clients.map((c) =>
      c.id === partnerClientId && c.partnerId === partnerId
        ? {
            ...c,
            status: 'REVOKED',
            hasActiveApiSecret: false,
            updatedAt: now(),
          }
        : c,
    )
  },

  async listFeePolicies(partnerId: string) {
    await delay()
    return feePolicies
      .filter((p) => p.partnerId === partnerId)
      .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))
  },

  async createFeePolicy(partnerId: string, body: CreatePartnerFeePolicyBody) {
    await delay()
    const created: PartnerFeePolicy = {
      id: crypto.randomUUID(),
      partnerId,
      feeTarget: body.feeTarget,
      feeRateBps: body.feeRateBps,
      fixedFeeAmount: String(body.fixedFeeAmount ?? 0),
      roundingRule: body.roundingRule ?? 'FLOOR',
      settlementCycle: body.settlementCycle ?? 'WEEKLY',
      settlementWeekday: body.settlementWeekday ?? null,
      paymentDueDays: body.paymentDueDays ?? 3,
      effectiveFrom: body.effectiveFrom,
      effectiveTo: body.effectiveTo ?? null,
      isActive: body.isActive ?? true,
      createdByUserId: 'admin-1',
      createdAt: now(),
      updatedAt: now(),
    }
    feePolicies = [created, ...feePolicies]
    return created
  },

  async deactivateFeePolicy(
    partnerId: string,
    policyId: string,
    _reason: string,
  ) {
    await delay()
    const policy = feePolicies.find(
      (p) => p.id === policyId && p.partnerId === partnerId,
    )
    if (!policy) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_FEE_POLICY_NOT_FOUND',
        message: '수수료 정책을 찾을 수 없어요.',
      })
    }
    if (!policy.isActive) {
      throw new ApiError({
        statusCode: 400,
        code: 'PARTNER_FEE_POLICY_INACTIVE',
        message: '이미 비활성인 수수료 정책이에요.',
      })
    }
    const updated: PartnerFeePolicy = {
      ...policy,
      isActive: false,
      effectiveTo: now(),
      updatedAt: now(),
    }
    feePolicies = feePolicies.map((p) => (p.id === policyId ? updated : p))
    return updated
  },
}
