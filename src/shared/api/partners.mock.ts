import type { PageResult } from '@/shared/api/types'
import { ApiError } from '@/shared/api/types'
import {
  mockUserPartnerLinks,
  seedLinkedPartner,
} from '@/shared/api/partner-links.mock-data'
import { delay } from '@/shared/lib/utils'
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

let partners: Partner[] = [structuredClone(seedLinkedPartner)]
let members: PartnerMember[] = []
let clients: PartnerClient[] = []
let feePolicies: PartnerFeePolicy[] = []
/** 연결 샘플 업체의 수수료 발생 내역 — 최신순 */
function seedFeeAccruals(): PartnerFeeAccrualListItem[] {
  const now = Date.now()
  const rows: Array<
    [
      number,
      PartnerFeeAccrualListItem['exchangeType'],
      string,
      PartnerFeeAccrualListItem['status'],
    ]
  > = [
    [2, 'CHARGE', '50000', 'ACCRUED'],
    [26, 'REDEEM', '120000', 'ACCRUED'],
    [50, 'CHARGE', '30000', 'ACCRUED'],
    [9 * 24, 'CHARGE', '80000', 'SETTLED'],
    [10 * 24, 'REDEEM', '20000', 'VOID'],
  ]
  return rows.map(([hoursAgo, exchangeType, grossAmount, status], index) => {
    const fee = String(Math.floor((Number(grossAmount) * 70) / 10000))
    const accruedAt = new Date(now - hoursAgo * 3_600_000).toISOString()
    return {
      id: `mock-accrual-${index + 1}`,
      partnerExchangeId: `mock-exchange-${index + 1}`,
      feePolicyId: 'mock-fee-policy',
      exchangeType,
      grossAmount,
      feeRateBps: 70,
      fixedFeeAmount: '0',
      percentageFeeAmount: fee,
      totalFeeAmount: fee,
      status,
      accruedAt,
      settledAt: status === 'SETTLED' ? accruedAt : null,
      exchangeNumber: `PX-MOCK-${String(index + 1).padStart(4, '0')}`,
      statementId: null,
      statementNumber: null,
    }
  })
}

const wallets = new Map<string, { availableBalance: string; creditLimit: string }>()

function walletOf(partnerId: string): PartnerWallet {
  const w = wallets.get(partnerId) ?? { availableBalance: '0', creditLimit: '0' }
  return {
    availableBalance: w.availableBalance,
    lockedBalance: '0',
    creditLimit: w.creditLimit,
    remainingCredit: (
      BigInt(w.availableBalance) + BigInt(w.creditLimit)
    ).toString(),
  }
}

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
      throw new ApiError({ statusCode: 404, code: 'PARTNER_NOT_FOUND', message: '업체를 찾을 수 없어요.' })
    }
    return partner
  },

  async getDashboard(partnerId: string): Promise<PartnerDashboard> {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError({ statusCode: 404, code: 'PARTNER_NOT_FOUND', message: '업체를 찾을 수 없어요.' })
    }
    const activePolicy = feePolicies.find(
      (p) => p.partnerId === partnerId && p.isActive,
    )
    const wallet = walletOf(partnerId)
    return {
      partnerId: partner.id,
      partnerCode: partner.code,
      partnerName: partner.name,
      partnerStatus: partner.status,
      timezone: 'Asia/Seoul',
      todayDate: new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10),
      todayFeeAmount: '0',
      cumulativeFeeAmount: '0',
      accruedFeeAmount: '0',
      todayChargeCount: 0,
      todayRedeemCount: 0,
      todayChargeAmount: '0',
      todayRedeemAmount: '0',
      activeFeePolicyId: activePolicy?.id ?? null,
      activeFeeRateBps: activePolicy?.feeRateBps ?? null,
      setup: {
        assetReady: false,
        feePolicyReady: Boolean(activePolicy),
        availableBalance: wallet.availableBalance,
        creditLimit: wallet.creditLimit,
        remainingCredit: wallet.remainingCredit,
      },
    }
  },

  async getWallet(partnerId: string): Promise<PartnerWallet> {
    await delay()
    if (!partners.some((p) => p.id === partnerId)) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_NOT_FOUND',
        message: '업체를 찾을 수 없어요.',
      })
    }
    return walletOf(partnerId)
  },

  async updateCreditLimit(
    partnerId: string,
    body: UpdatePartnerCreditLimitBody,
  ): Promise<PartnerWallet> {
    await delay()
    if (!partners.some((p) => p.id === partnerId)) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_NOT_FOUND',
        message: '업체를 찾을 수 없어요.',
      })
    }
    if (!/^(0|[1-9]\d*)$/.test(body.creditLimit)) {
      throw new ApiError({
        statusCode: 400,
        code: 'PARTNER_CREDIT_LIMIT_INVALID',
        message: '마이너스 한도는 0 이상의 정수여야 해요.',
      })
    }
    const current = walletOf(partnerId)
    wallets.set(partnerId, {
      availableBalance: current.availableBalance,
      creditLimit: body.creditLimit,
    })
    return walletOf(partnerId)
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
      throw new ApiError({ statusCode: 404, code: 'PARTNER_NOT_FOUND', message: '업체를 찾을 수 없어요.' })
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

  async listUserLinks(partnerId: string): Promise<AdminUserPartnerLink[]> {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_NOT_FOUND',
        message: '업체를 찾을 수 없어요.',
      })
    }
    return mockUserPartnerLinks
      .filter((link) => link.partnerId === partnerId)
      .map((link) => ({ ...link }))
      .sort((a, b) => b.linkedAt.localeCompare(a.linkedAt))
  },

  async listExchanges(
    partnerId: string,
    params: import('@/shared/types/partner').PartnerExchangeSearchParams = {},
  ) {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_NOT_FOUND',
        message: '업체를 찾을 수 없어요.',
      })
    }
    const page = params.page ?? 1
    const size = params.size ?? 20
    return {
      items: [] as import('@/shared/types/partner').PartnerExchangeListItem[],
      pagination: {
        page,
        size,
        totalItems: 0,
        totalPages: 1,
      },
    }
  },

  async listFeeAccruals(
    partnerId: string,
    params: PartnerFeeAccrualSearchParams = {},
  ): Promise<PageResult<PartnerFeeAccrualListItem>> {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError({
        statusCode: 404,
        code: 'PARTNER_NOT_FOUND',
        message: '업체를 찾을 수 없어요.',
      })
    }
    const page = params.page ?? 1
    const size = params.size ?? 20
    // 서버와 같게 from 이상 · to 미만
    const source = partnerId === seedLinkedPartner.id ? seedFeeAccruals() : []
    const filtered = source.filter(
      (row) =>
        (!params.exchangeType ||
          params.exchangeType === 'ALL' ||
          row.exchangeType === params.exchangeType) &&
        (!params.status ||
          params.status === 'ALL' ||
          row.status === params.status) &&
        (!params.from || row.accruedAt >= params.from) &&
        (!params.to || row.accruedAt < params.to),
    )
    return {
      items: filtered.slice((page - 1) * size, page * size),
      pagination: {
        page,
        size,
        totalItems: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / size)),
      },
    }
  },

  async assignMember(partnerId: string, body: AssignPartnerMemberBody) {
    await delay()
    const partner = partners.find((p) => p.id === partnerId)
    if (!partner) {
      throw new ApiError({ statusCode: 404, code: 'PARTNER_NOT_FOUND', message: '업체를 찾을 수 없어요.' })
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
      processingModel: 'LEGACY_CONFIRM',
      operationsBaseUrl: null,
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
      processingModel: body.processingModel ?? current.processingModel,
      operationsBaseUrl:
        body.operationsBaseUrl !== undefined
          ? body.operationsBaseUrl?.trim() || null
          : current.operationsBaseUrl,
      scopes: body.scopes ?? current.scopes,
      origins: body.origins ?? current.origins,
      updatedAt: now(),
    }
    clients = clients.map((c) => (c.id === partnerClientId ? updated : c))

    const sameSet = (a: string[], b: string[]) =>
      a.length === b.length && b.every((v) => a.includes(v))
    const changedFields: PartnerClientUpdated['changeSummary']['changedFields'] =
      []
    if (current.name !== updated.name) changedFields.push('name')
    if (current.webhookUrl !== updated.webhookUrl) changedFields.push('webhookUrl')
    if (current.processingModel !== updated.processingModel)
      changedFields.push('processingModel')
    if (current.operationsBaseUrl !== updated.operationsBaseUrl)
      changedFields.push('operationsBaseUrl')
    if (!sameSet(current.scopes, updated.scopes)) changedFields.push('scopes')
    if (!sameSet(current.origins, updated.origins)) changedFields.push('origins')
    const becameOps =
      updated.processingModel === 'BRIT_OPERATIONS' &&
      current.processingModel !== 'BRIT_OPERATIONS'
    const issueOps = body.issueOperationsSigningSecret === true || becameOps
    const issueWebhook =
      body.issueWebhookSecret === true ||
      (Boolean(updated.webhookUrl) && !current.webhookUrl)
    const issuedSecrets: PartnerClientUpdated['changeSummary']['issuedSecrets'] =
      []
    if (issueOps) issuedSecrets.push('OPERATIONS_SIGNING_SECRET')
    if (issueWebhook) issuedSecrets.push('WEBHOOK_SECRET')
    const notices: string[] = []
    if (changedFields.length === 0 && issuedSecrets.length === 0) {
      notices.push('바뀐 값이 없어요.')
    }
    if (changedFields.includes('webhookUrl') && updated.webhookUrl) {
      notices.push('(샘플) 대기 중이던 Webhook 0건을 새 주소로 보내요.')
    }

    return {
      ...updated,
      apiSecretPlaintext: null,
      operationsSigningSecretPlaintext: issueOps
        ? `brt_mock_${crypto.randomUUID()}`
        : null,
      webhookSecretPlaintext: issueWebhook
        ? `brt_mock_${crypto.randomUUID()}`
        : null,
      changeSummary: {
        changedFields,
        webhookDeliveriesRedirected: 0,
        webhookDeliveriesSkipped: 0,
        issuedSecrets,
        notices,
      },
    } satisfies PartnerClientUpdated
  },

  async getClientInFlight(
    partnerId: string,
    partnerClientId: string,
  ): Promise<PartnerClientInFlight> {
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
    return {
      partnerClientId,
      checkedAt: new Date().toISOString(),
      inFlightExchangeCount: 0,
      reconciliationRequiredCount: 0,
      processingPaymentIntentCount: 0,
      pendingWebhookDeliveryCount: 0,
      failedWebhookDeliveryCount: 0,
      readyToSwitchOperations: true,
      notices: [],
      message: '(샘플) 진행 중인 거래가 없어요. 지금 연동 주소를 바꿔도 돼요.',
    }
  },

  async testClientWebhook(
    partnerId: string,
    partnerClientId: string,
  ): Promise<PartnerWebhookTestResult> {
    await delay()
    const client = clients.find(
      (c) => c.id === partnerClientId && c.partnerId === partnerId,
    )
    if (!client?.webhookUrl) {
      throw new ApiError({
        statusCode: 400,
        code: 'PARTNER_WEBHOOK_URL_NOT_CONFIGURED',
        message:
          '업체 Client에 Webhook URL이 없어요. 먼저 Webhook URL을 등록해 주세요.',
      })
    }
    return {
      ok: true,
      eventId: crypto.randomUUID(),
      destinationUrl: client.webhookUrl,
      httpStatus: 200,
      durationMs: 120,
      keyId: 'mock-key',
      sentPreviousSignature: false,
      errorCode: null,
      responseSnippet: null,
      message: '(샘플) 업체 서버가 200로 응답했어요. 알림을 받을 준비가 됐어요.',
    }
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
    if (!body.effectiveTo && body.feeRateBps === 0 && !body.fixedFeeAmount) {
      throw new ApiError({
        statusCode: 400,
        code: 'PARTNER_FEE_POLICY_ZERO_RATE_REQUIRES_END',
        message: '수수료 0%는 적용 종료 시각이 있는 기간 한정 정책으로만 등록할 수 있어요.',
      })
    }
    const created: PartnerFeePolicy = {
      id: crypto.randomUUID(),
      partnerId,
      feeTarget: body.feeTarget,
      feeRateBps: body.feeRateBps,
      fixedFeeAmount: String(body.fixedFeeAmount ?? 0),
      roundingRule: body.roundingRule ?? 'FLOOR',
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

  async listReconciliations(_params: ReconciliationSearchParams = {}) {
    await delay()
    return pageOf<ReconciliationQueueItem>([])
  },

  async getReconMetrics(): Promise<ReconciliationMetrics> {
    await delay()
    return {
      reconciliationRequiredCount: 0,
      lockedAmountTotal: '0',
      oldestAgeMinutes: null,
      partnerSucceededBritOpenCount: 0,
      webhookDeliveryFailedCount: 0,
    }
  },

  async getReconDetail(
    partnerId: string,
    exchangeId: string,
  ): Promise<ReconciliationDetail> {
    await delay()
    throw new ApiError({
      statusCode: 404,
      code: 'PARTNER_EXCHANGE_NOT_FOUND',
      message: `결과 확인 대상을 찾을 수 없어요. (${partnerId}/${exchangeId})`,
    })
  },

  async syncExchange(
    _partnerId: string,
    _exchangeId: string,
    _body: ReconActionBody = {},
  ) {
    await delay()
    return { status: 'PARTNER_PROCESSING' }
  },

  async settleExchange(
    _partnerId: string,
    _exchangeId: string,
    _body: ReconActionBody = {},
  ) {
    await delay()
    return { status: 'COMPLETED', alreadySettled: false }
  },

  async addOpsNote(
    _partnerId: string,
    _exchangeId: string,
    body: CreateOpsNoteBody,
  ): Promise<ReconciliationOpsNote> {
    await delay()
    return {
      id: crypto.randomUUID(),
      authorUserId: 'mock-admin',
      note: body.note,
      action: 'NOTE',
      createdAt: now(),
    }
  },

  async retryWebhook(
    _partnerId: string,
    deliveryId: string,
    _body: ReconActionBody = {},
  ) {
    await delay()
    const result: PartnerWebhookRetryResult = {
      id: deliveryId,
      status: 'PENDING',
      destinationUrl: 'https://shop.example/webhooks/brit',
      previousDestinationUrl: null,
      remainingAttempts: 1,
      message: '(샘플) 현재 Webhook URL로 곧 다시 보내요. (최대 1회 시도)',
    }
    return result
  },
}
