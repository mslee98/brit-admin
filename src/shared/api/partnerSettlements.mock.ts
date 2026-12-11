import { seedLinkedPartner } from '@/shared/api/partner-links.mock-data'
import { ApiError, type PageResult } from '@/shared/api/types'
import { delay } from '@/shared/lib/utils'
import type {
  ChangePartnerSettlementPolicyBody,
  PartnerSettlementAllocation,
  PartnerSettlementAllocationInput,
  PartnerSettlementDeposit,
  PartnerSettlementDepositDetail,
  PartnerSettlementDepositFile,
  PartnerSettlementDepositSearchParams,
  PartnerSettlementEntityType,
  PartnerSettlementEvent,
  PartnerSettlementEventAction,
  PartnerSettlementPolicy,
  PartnerSettlementRefund,
  PartnerSettlementStatement,
  PartnerSettlementStatementDetail,
  PartnerSettlementStatementItem,
  PartnerSettlementStatementSearchParams,
  RecordPartnerSettlementDepositBody,
  RecordPartnerSettlementRefundBody,
  VoidPartnerSettlementStatementBody,
} from '@/shared/types/partnerSettlement'

/**
 * 서버 규칙을 흉내 낸 메모리 저장소 (AD-7 B).
 * 배분 한도 · 상태 재계산 · 배분 있는 정산서 무효 거부 · 중복 TXID 거부만 맞춘다.
 */

const MOCK_ADMIN = 'mock-admin'
const DAY = 86_400_000

const policies: PartnerSettlementPolicy[] = []
const statements: PartnerSettlementStatement[] = []
const items: Array<PartnerSettlementStatementItem & { statementId: string }> =
  []
const deposits: PartnerSettlementDeposit[] = []
const files: Array<PartnerSettlementDepositFile & { depositId: string }> = []
const allocations: PartnerSettlementAllocation[] = []
const events: Array<PartnerSettlementEvent & { partnerId: string }> = []
const refunds: Array<PartnerSettlementRefund & { depositId: string }> = []
/** 비공개 증빙 내용 — 서버처럼 id로만 내려받는다 */
const fileBlobs = new Map<string, Blob>()
/** Idempotency-Key → 입금 id·본문 (서버 request_hash처럼 본문이 다르면 409) */
const idempotency = new Map<string, { depositId: string; body: string }>()
let seeded = false
let sequence = 0

/** 서버와 같은 송금 식별값 정규화 — TXID는 소문자·0x 없음, 은행 거래번호는 공백 없이 대문자 */
const normalizeTxHash = (txHash?: string) =>
  txHash?.trim().toLowerCase().replace(/^0x/, '') ?? ''
const normalizeBankTransactionId = (bankTransactionId?: string) =>
  bankTransactionId?.replace(/\s+/g, '').toUpperCase() || null

/** 서버 request_hash처럼 키·배분 순서와 송금 식별값 표기에 관계없이 같은 내용이면 같은 값 */
const depositRequestKey = (
  partnerId: string,
  body: RecordPartnerSettlementDepositBody,
): string => {
  const payload: Record<string, unknown> = {
    ...body,
    partnerId,
    txHash: body.txHash === undefined ? null : normalizeTxHash(body.txHash),
    bankTransactionId: normalizeBankTransactionId(body.bankTransactionId),
    depositedAt: new Date(body.depositedAt).toISOString(),
    memo: body.memo?.trim() || null,
    allocations: [...(body.allocations ?? [])]
      .sort((a, b) => a.statementId.localeCompare(b.statementId))
      .map((allocation) => [allocation.statementId, allocation.krwAmount]),
  }
  return JSON.stringify(
    Object.keys(payload)
      .sort()
      .map((key) => [key, payload[key] ?? null]),
  )
}

const nextId = (prefix: string) => `mock-${prefix}-${++sequence}`
const nowIso = () => new Date().toISOString()
const big = (value: string) => BigInt(value)

function fail(statusCode: number, code: string, message: string): never {
  throw new ApiError({ statusCode, code, message })
}

function kstMidnight(daysAgo: number): Date {
  const kst = new Date(Date.now() + 9 * 3_600_000)
  kst.setUTCHours(0, 0, 0, 0)
  return new Date(kst.getTime() - 9 * 3_600_000 - daysAgo * DAY)
}

function numberOf(prefix: 'PS' | 'PD', at: Date): string {
  const ymd = at.toISOString().slice(0, 10).replaceAll('-', '')
  return `${prefix}-${ymd}-${String(++sequence).padStart(6, '0')}`
}

function record(
  partnerId: string,
  entityType: PartnerSettlementEntityType,
  entityId: string,
  action: PartnerSettlementEventAction,
  extra: Partial<PartnerSettlementEvent> = {},
) {
  events.push({
    id: nextId('event'),
    partnerId,
    entityType,
    entityId,
    action,
    fromStatus: null,
    toStatus: null,
    beforeData: null,
    afterData: null,
    reason: null,
    actorUserId: MOCK_ADMIN,
    createdAt: nowIso(),
    ...extra,
  })
}

function seedStatement(
  partnerId: string,
  policyId: string,
  daysAgo: number,
  current: string[],
  carried: string[],
): PartnerSettlementStatement {
  const end = kstMidnight(daysAgo)
  const start = new Date(end.getTime() - DAY)
  const sum = (values: string[]) =>
    values.reduce((acc, v) => acc + big(v), 0n).toString()
  const statement: PartnerSettlementStatement = {
    id: nextId('statement'),
    statementNumber: numberOf('PS', end),
    partnerId,
    settlementPolicyId: policyId,
    policySnapshot: { cycle: 'DAILY', cutoffHour: 0, paymentDueDays: 3 },
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    dueAt: new Date(end.getTime() + 3 * DAY).toISOString(),
    originalDueAt: new Date(end.getTime() + 3 * DAY).toISOString(),
    generationType: 'SCHEDULED',
    currentCount: current.length,
    currentAmount: sum(current),
    carriedCount: carried.length,
    carriedAmount: sum(carried),
    totalAmount: sum([...current, ...carried]),
    paidAmount: '0',
    outstandingAmount: sum([...current, ...carried]),
    status: 'ISSUED',
    isOverdue: false,
    paidAt: null,
    voidedAt: null,
    voidedByUserId: null,
    voidReasonCode: null,
    voidReason: null,
    createdByUserId: null,
    createdAt: end.toISOString(),
  }
  statements.push(statement)
  ;[...current.map((v) => [v, false] as const), ...carried.map((v) => [v, true] as const)].forEach(
    ([fee, isCarriedOver], index) => {
      const accruedAt = new Date(
        (isCarriedOver ? start.getTime() - DAY : start.getTime()) +
          (index + 1) * 3_600_000,
      ).toISOString()
      items.push({
        id: nextId('item'),
        statementId: statement.id,
        accrualId: nextId('accrual'),
        partnerExchangeId: nextId('exchange'),
        exchangeNumber: `PX-MOCK-${String(sequence).padStart(4, '0')}`,
        exchangeType: index % 2 === 0 ? 'CHARGE' : 'REDEEM',
        feeAmount: fee,
        accruedAt,
        isCarriedOver,
        releasedAt: null,
      })
    },
  )
  record(partnerId, 'STATEMENT', statement.id, 'STATEMENT_CREATED', {
    toStatus: 'ISSUED',
    actorUserId: null,
    createdAt: end.toISOString(),
  })
  return statement
}

function ensureSeed() {
  if (seeded) return
  seeded = true
  const partnerId = seedLinkedPartner.id
  const policy: PartnerSettlementPolicy = {
    id: nextId('policy'),
    partnerId,
    cycle: 'DAILY',
    weekday: null,
    monthDay: null,
    intervalDays: null,
    anchorDate: null,
    cutoffHour: 0,
    paymentDueDays: 3,
    source: 'MIGRATED',
    isCurrent: true,
    requiresReview: true,
    reviewNote: '수수료 정책마다 정산 값이 달라요: WEEKLY/1/7, DAILY/-/3',
    reason: null,
    createdByUserId: null,
    createdAt: new Date(Date.now() - 30 * DAY).toISOString(),
  }
  policies.push(policy)
  const old = seedStatement(partnerId, policy.id, 5, ['350', '840'], [])
  const middle = seedStatement(partnerId, policy.id, 2, ['210'], ['140'])
  seedStatement(partnerId, policy.id, 0, ['350', '840', '210'], [])

  const deposit: PartnerSettlementDeposit = {
    id: nextId('deposit'),
    depositNumber: numberOf('PD', new Date(Date.now() - DAY)),
    partnerId,
    method: 'USDT',
    source: 'MANUAL',
    externalReference: null,
    krwAmount: '1400',
    depositedAt: new Date(Date.now() - DAY).toISOString(),
    network: 'TRON_TRC20',
    txHash: 'a'.repeat(64),
    eventIndex: 0,
    assetAmount: '1.000000',
    fromAddress: 'TXmockSenderAddress0000000000000000',
    toAddress: 'TXmockBritReceiver00000000000000000',
    exchangeRate: '1400.0000',
    depositorName: null,
    bankTransactionId: null,
    memo: '샘플 입금',
    status: 'CONFIRMED',
    allocatedKrwAmount: '0',
    refundedKrwAmount: '0',
    unallocatedKrwAmount: '1400',
    recordedByUserId: MOCK_ADMIN,
    canceledAt: null,
    canceledByUserId: null,
    cancelReason: null,
    createdAt: new Date(Date.now() - DAY).toISOString(),
  }
  deposits.push(deposit)
  record(partnerId, 'DEPOSIT', deposit.id, 'DEPOSIT_RECORDED', {
    toStatus: 'CONFIRMED',
  })
  allocateRows(deposit, [{ statementId: old.id, krwAmount: '1190' }])
  void middle
}

function requirePartner(partnerId: string) {
  ensureSeed()
  if (partnerId !== seedLinkedPartner.id && !policies.some((p) => p.partnerId === partnerId)) {
    // 다른 mock 업체는 기본 DAILY 정책만 있다고 본다
    policies.push({
      id: nextId('policy'),
      partnerId,
      cycle: 'DAILY',
      weekday: null,
      monthDay: null,
      intervalDays: null,
      anchorDate: null,
      cutoffHour: 0,
      paymentDueDays: 3,
      source: 'DEFAULT',
      isCurrent: true,
      requiresReview: false,
      reviewNote: null,
      reason: null,
      createdByUserId: null,
      createdAt: nowIso(),
    })
  }
}

function refreshStatement(statement: PartnerSettlementStatement) {
  const paid = allocations
    .filter((a) => a.statementId === statement.id && a.status === 'ACTIVE')
    .reduce((acc, a) => acc + big(a.krwAmount), 0n)
  const before = statement.status
  statement.paidAmount = paid.toString()
  if (statement.status !== 'VOID') {
    statement.status =
      paid === 0n
        ? 'ISSUED'
        : paid >= big(statement.totalAmount)
          ? 'PAID'
          : 'PARTIALLY_PAID'
    statement.paidAt =
      statement.status === 'PAID' ? (statement.paidAt ?? nowIso()) : null
  }
  statement.outstandingAmount =
    statement.status === 'VOID'
      ? '0'
      : (big(statement.totalAmount) - paid).toString()
  if (before !== statement.status) {
    record(statement.partnerId, 'STATEMENT', statement.id, 'STATEMENT_STATUS_CHANGED', {
      fromStatus: before,
      toStatus: statement.status,
    })
  }
}

function refreshDeposit(deposit: PartnerSettlementDeposit) {
  const allocated = allocations
    .filter((a) => a.depositId === deposit.id && a.status === 'ACTIVE')
    .reduce((acc, a) => acc + big(a.krwAmount), 0n)
  deposit.allocatedKrwAmount = allocated.toString()
  deposit.unallocatedKrwAmount =
    deposit.status === 'CANCELED'
      ? '0'
      : (big(deposit.krwAmount) - allocated - big(deposit.refundedKrwAmount)).toString()
}

function withOverdue(statement: PartnerSettlementStatement): PartnerSettlementStatement {
  return {
    ...statement,
    isOverdue:
      statement.status !== 'PAID' &&
      statement.status !== 'VOID' &&
      new Date(statement.dueAt).getTime() < Date.now(),
  }
}

function statementOf(partnerId: string, statementId: string) {
  const statement = statements.find(
    (s) => s.id === statementId && s.partnerId === partnerId,
  )
  if (!statement) {
    fail(404, 'PARTNER_SETTLEMENT_STATEMENT_NOT_FOUND', '정산서를 찾을 수 없어요.')
  }
  return statement
}

function depositOf(partnerId: string, depositId: string) {
  const deposit = deposits.find(
    (d) => d.id === depositId && d.partnerId === partnerId,
  )
  if (!deposit) {
    fail(404, 'PARTNER_SETTLEMENT_DEPOSIT_NOT_FOUND', '입금을 찾을 수 없어요.')
  }
  return deposit
}

function withNumbers(allocation: PartnerSettlementAllocation): PartnerSettlementAllocation {
  return {
    ...allocation,
    depositNumber:
      deposits.find((d) => d.id === allocation.depositId)?.depositNumber ?? null,
    statementNumber:
      statements.find((s) => s.id === allocation.statementId)?.statementNumber ??
      null,
  }
}

function depositDetail(deposit: PartnerSettlementDeposit): PartnerSettlementDepositDetail {
  const own = allocations.filter((a) => a.depositId === deposit.id)
  const ids = new Set([deposit.id, ...own.map((a) => a.id)])
  return {
    ...deposit,
    files: files
      .filter((f) => f.depositId === deposit.id)
      .map(({ depositId: _depositId, ...rest }) => rest),
    allocations: own.map(withNumbers),
    refunds: refunds
      .filter((r) => r.depositId === deposit.id)
      .map(({ depositId: _depositId, ...rest }) => rest),
    events: events
      .filter((e) => ids.has(e.entityId))
      .map(({ partnerId: _partnerId, ...rest }) => rest),
  }
}

function allocateRows(
  deposit: PartnerSettlementDeposit,
  inputs: PartnerSettlementAllocationInput[],
) {
  if (deposit.status === 'CANCELED') {
    fail(409, 'PARTNER_SETTLEMENT_DEPOSIT_CANCELED', '취소된 입금이에요.')
  }
  const total = inputs.reduce((acc, i) => acc + big(i.krwAmount), 0n)
  if (total > big(deposit.unallocatedKrwAmount)) {
    fail(
      400,
      'PARTNER_SETTLEMENT_ALLOCATION_EXCEEDS_DEPOSIT',
      '배분 금액이 입금의 남은 금액보다 커요.',
    )
  }
  for (const input of inputs) {
    const statement = statementOf(deposit.partnerId, input.statementId)
    if (statement.status === 'VOID') {
      fail(409, 'PARTNER_SETTLEMENT_STATEMENT_VOIDED', '무효 처리된 정산서예요.')
    }
    if (big(input.krwAmount) > big(statement.outstandingAmount)) {
      fail(
        400,
        'PARTNER_SETTLEMENT_ALLOCATION_EXCEEDS_STATEMENT',
        '배분 금액이 정산서의 남은 금액보다 커요.',
      )
    }
  }
  for (const input of inputs) {
    const allocation: PartnerSettlementAllocation = {
      id: nextId('allocation'),
      depositId: deposit.id,
      depositNumber: null,
      statementId: input.statementId,
      statementNumber: null,
      krwAmount: input.krwAmount,
      status: 'ACTIVE',
      createdByUserId: MOCK_ADMIN,
      createdAt: nowIso(),
      canceledAt: null,
      canceledByUserId: null,
      cancelReason: null,
    }
    allocations.push(allocation)
    record(deposit.partnerId, 'ALLOCATION', allocation.id, 'ALLOCATION_CREATED', {
      toStatus: 'ACTIVE',
      afterData: { krwAmount: input.krwAmount },
    })
    refreshStatement(statementOf(deposit.partnerId, input.statementId))
  }
  refreshDeposit(deposit)
}

function cancelAllocationRow(allocation: PartnerSettlementAllocation, reason: string) {
  allocation.status = 'CANCELED'
  allocation.canceledAt = nowIso()
  allocation.canceledByUserId = MOCK_ADMIN
  allocation.cancelReason = reason
  const deposit = deposits.find((d) => d.id === allocation.depositId)
  const statement = statements.find((s) => s.id === allocation.statementId)
  if (statement) {
    record(statement.partnerId, 'ALLOCATION', allocation.id, 'ALLOCATION_CANCELED', {
      fromStatus: 'ACTIVE',
      toStatus: 'CANCELED',
      reason,
    })
    refreshStatement(statement)
  }
  if (deposit) refreshDeposit(deposit)
}

export const partnerSettlementsMockApi = {
  async getPolicy(partnerId: string): Promise<PartnerSettlementPolicy> {
    await delay()
    requirePartner(partnerId)
    const policy = policies.find((p) => p.partnerId === partnerId && p.isCurrent)
    if (!policy) {
      fail(404, 'PARTNER_SETTLEMENT_POLICY_NOT_FOUND', '정산 정책을 찾을 수 없어요.')
    }
    return { ...policy }
  },

  async listPolicyHistory(partnerId: string): Promise<PartnerSettlementPolicy[]> {
    await delay()
    requirePartner(partnerId)
    return policies
      .filter((p) => p.partnerId === partnerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((p) => ({ ...p }))
  },

  async changePolicy(
    partnerId: string,
    body: ChangePartnerSettlementPolicyBody,
  ): Promise<PartnerSettlementPolicy> {
    await delay()
    requirePartner(partnerId)
    const previous = policies.find((p) => p.partnerId === partnerId && p.isCurrent)
    if (previous) previous.isCurrent = false
    const policy: PartnerSettlementPolicy = {
      id: nextId('policy'),
      partnerId,
      cycle: body.cycle,
      weekday: body.cycle === 'WEEKLY' ? (body.weekday ?? null) : null,
      monthDay: body.cycle === 'MONTHLY' ? (body.monthDay ?? null) : null,
      intervalDays:
        body.cycle === 'EVERY_N_DAYS' ? (body.intervalDays ?? null) : null,
      anchorDate: body.cycle === 'EVERY_N_DAYS' ? (body.anchorDate ?? null) : null,
      cutoffHour: body.cutoffHour,
      paymentDueDays: body.paymentDueDays,
      source: 'ADMIN',
      isCurrent: true,
      requiresReview: false,
      reviewNote: null,
      reason: body.reason,
      createdByUserId: MOCK_ADMIN,
      createdAt: nowIso(),
    }
    policies.push(policy)
    record(partnerId, 'POLICY', policy.id, 'POLICY_CHANGED', { reason: body.reason })
    return { ...policy }
  },

  async listStatements(
    partnerId: string,
    params: PartnerSettlementStatementSearchParams = {},
  ): Promise<PageResult<PartnerSettlementStatement>> {
    await delay()
    requirePartner(partnerId)
    const page = params.page ?? 1
    const size = params.size ?? 20
    const filtered = statements
      .filter(
        (s) =>
          s.partnerId === partnerId &&
          (!params.status || params.status === 'ALL' || s.status === params.status),
      )
      .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))
    return {
      items: filtered.slice((page - 1) * size, page * size).map(withOverdue),
      pagination: {
        page,
        size,
        totalItems: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / size)),
      },
    }
  },

  async createStatement(
    partnerId: string,
    periodEnd: string,
  ): Promise<PartnerSettlementStatement> {
    await delay()
    requirePartner(partnerId)
    const end = new Date(periodEnd)
    if (end.getTime() > Date.now()) {
      fail(
        400,
        'PARTNER_SETTLEMENT_PERIOD_INVALID',
        '정산 기간 끝은 지금 이전이고, 마지막 정산서 기간 끝보다 뒤여야 해요.',
      )
    }
    fail(400, 'PARTNER_SETTLEMENT_NOTHING_TO_BILL', '이 기간에 정산할 수수료가 없어요.')
  },

  async getStatement(
    partnerId: string,
    statementId: string,
  ): Promise<PartnerSettlementStatementDetail> {
    await delay()
    requirePartner(partnerId)
    const statement = statementOf(partnerId, statementId)
    const own = allocations.filter((a) => a.statementId === statementId)
    const ids = new Set([statementId, ...own.map((a) => a.id)])
    return {
      ...withOverdue(statement),
      items: items
        .filter((i) => i.statementId === statementId)
        .map(({ statementId: _statementId, ...rest }) => rest),
      allocations: own.map(withNumbers),
      events: events
        .filter((e) => ids.has(e.entityId))
        .map(({ partnerId: _partnerId, ...rest }) => rest),
    }
  },

  async voidStatement(
    partnerId: string,
    statementId: string,
    body: VoidPartnerSettlementStatementBody,
  ): Promise<PartnerSettlementStatement> {
    await delay()
    requirePartner(partnerId)
    const statement = statementOf(partnerId, statementId)
    if (statement.status === 'VOID') {
      fail(409, 'PARTNER_SETTLEMENT_STATEMENT_VOIDED', '이미 무효 처리된 정산서예요.')
    }
    if (allocations.some((a) => a.statementId === statementId && a.status === 'ACTIVE')) {
      fail(
        409,
        'PARTNER_SETTLEMENT_STATEMENT_HAS_ALLOCATIONS',
        '입금이 배분된 정산서예요. 배분을 먼저 취소해 주세요.',
      )
    }
    const before = statement.status
    statement.status = 'VOID'
    statement.voidedAt = nowIso()
    statement.voidedByUserId = MOCK_ADMIN
    statement.voidReasonCode = body.reasonCode
    statement.voidReason = body.reason
    statement.outstandingAmount = '0'
    for (const item of items) {
      if (item.statementId === statementId) item.releasedAt = statement.voidedAt
    }
    record(partnerId, 'STATEMENT', statementId, 'STATEMENT_VOIDED', {
      fromStatus: before,
      toStatus: 'VOID',
      reason: body.reason,
    })
    return withOverdue(statement)
  },

  async listDeposits(
    partnerId: string,
    params: PartnerSettlementDepositSearchParams = {},
  ): Promise<PageResult<PartnerSettlementDeposit>> {
    await delay()
    requirePartner(partnerId)
    const page = params.page ?? 1
    const size = params.size ?? 20
    const filtered = deposits
      .filter(
        (d) =>
          d.partnerId === partnerId &&
          (!params.status || params.status === 'ALL' || d.status === params.status) &&
          (!params.method || params.method === 'ALL' || d.method === params.method),
      )
      .sort((a, b) => b.depositedAt.localeCompare(a.depositedAt))
    return {
      items: filtered.slice((page - 1) * size, page * size).map((d) => ({ ...d })),
      pagination: {
        page,
        size,
        totalItems: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / size)),
      },
    }
  },

  async recordDeposit(
    partnerId: string,
    body: RecordPartnerSettlementDepositBody,
    idempotencyKey: string,
  ): Promise<PartnerSettlementDepositDetail> {
    await delay()
    requirePartner(partnerId)
    const replay = idempotency.get(idempotencyKey)
    if (replay) {
      if (replay.body !== depositRequestKey(partnerId, body)) {
        fail(
          409,
          'IDEMPOTENCY_KEY_CONFLICT',
          '동일한 Idempotency-Key로 다른 내용의 요청이 이미 있어요.',
        )
      }
      return depositDetail(depositOf(partnerId, replay.depositId))
    }
    let krwAmount = body.krwAmount ?? '0'
    if (body.method === 'USDT') {
      const [whole, fraction = ''] = (body.assetAmount ?? '0').split('.')
      const [rateWhole, rateFraction = ''] = (body.exchangeRate ?? '0').split('.')
      const asset = big(whole + fraction.padEnd(6, '0').slice(0, 6))
      const rate = big(rateWhole + rateFraction.padEnd(4, '0').slice(0, 4))
      krwAmount = ((asset * rate) / 10_000_000_000n).toString()
      const txHash = normalizeTxHash(body.txHash)
      if (
        deposits.some(
          (d) =>
            d.status !== 'CANCELED' &&
            d.network === body.network &&
            d.txHash === txHash &&
            d.eventIndex === (body.eventIndex ?? 0),
        )
      ) {
        fail(
          409,
          'PARTNER_SETTLEMENT_DEPOSIT_DUPLICATE_TRANSFER',
          '이미 등록된 입금 거래예요.',
        )
      }
    }
    const bankTransactionId =
      body.method === 'BANK_TRANSFER'
        ? normalizeBankTransactionId(body.bankTransactionId)
        : null
    if (
      bankTransactionId &&
      deposits.some(
        (d) => d.status !== 'CANCELED' && d.bankTransactionId === bankTransactionId,
      )
    ) {
      fail(
        409,
        'PARTNER_SETTLEMENT_DEPOSIT_DUPLICATE_TRANSFER',
        '이미 등록된 입금 거래예요.',
      )
    }
    const deposit: PartnerSettlementDeposit = {
      id: nextId('deposit'),
      depositNumber: numberOf('PD', new Date()),
      partnerId,
      method: body.method,
      source: 'MANUAL',
      externalReference: null,
      krwAmount,
      depositedAt: body.depositedAt,
      network: body.method === 'USDT' ? (body.network ?? null) : null,
      txHash: body.method === 'USDT' ? normalizeTxHash(body.txHash) || null : null,
      eventIndex: body.method === 'USDT' ? (body.eventIndex ?? 0) : null,
      assetAmount: body.method === 'USDT' ? (body.assetAmount ?? null) : null,
      fromAddress: body.fromAddress ?? null,
      toAddress: body.toAddress ?? null,
      exchangeRate: body.method === 'USDT' ? (body.exchangeRate ?? null) : null,
      depositorName: body.depositorName ?? null,
      bankTransactionId,
      memo: body.memo ?? null,
      status: 'CONFIRMED',
      allocatedKrwAmount: '0',
      refundedKrwAmount: '0',
      unallocatedKrwAmount: krwAmount,
      recordedByUserId: MOCK_ADMIN,
      canceledAt: null,
      canceledByUserId: null,
      cancelReason: null,
      createdAt: nowIso(),
    }
    deposits.push(deposit)
    idempotency.set(idempotencyKey, {
      depositId: deposit.id,
      body: depositRequestKey(partnerId, body),
    })
    record(partnerId, 'DEPOSIT', deposit.id, 'DEPOSIT_RECORDED', {
      toStatus: 'CONFIRMED',
    })
    if (body.allocations?.length) allocateRows(deposit, body.allocations)
    return depositDetail(deposit)
  },

  async getDeposit(
    partnerId: string,
    depositId: string,
  ): Promise<PartnerSettlementDepositDetail> {
    await delay()
    requirePartner(partnerId)
    return depositDetail(depositOf(partnerId, depositId))
  },

  async allocate(
    partnerId: string,
    depositId: string,
    inputs: PartnerSettlementAllocationInput[],
  ): Promise<PartnerSettlementDepositDetail> {
    await delay()
    requirePartner(partnerId)
    const deposit = depositOf(partnerId, depositId)
    allocateRows(deposit, inputs)
    return depositDetail(deposit)
  },

  async attachFiles(
    partnerId: string,
    depositId: string,
    uploads: File[],
  ): Promise<PartnerSettlementDepositDetail> {
    await delay()
    requirePartner(partnerId)
    const deposit = depositOf(partnerId, depositId)
    for (const file of uploads) {
      const id = nextId('file')
      fileBlobs.set(id, file)
      files.push({
        id,
        depositId,
        url: `/admin/partners/${partnerId}/settlement-deposits/${depositId}/files/${id}`,
        mimeType: file.type,
        originalName: file.name,
        sizeBytes: file.size,
        uploadedByUserId: MOCK_ADMIN,
        createdAt: nowIso(),
      })
    }
    record(partnerId, 'DEPOSIT', depositId, 'DEPOSIT_FILE_ATTACHED', {
      afterData: { count: uploads.length },
    })
    return depositDetail(deposit)
  },

  async cancelDeposit(
    partnerId: string,
    depositId: string,
    reason: string,
  ): Promise<PartnerSettlementDepositDetail> {
    await delay()
    requirePartner(partnerId)
    const deposit = depositOf(partnerId, depositId)
    if (deposit.status === 'CANCELED') {
      fail(409, 'PARTNER_SETTLEMENT_DEPOSIT_CANCELED', '이미 취소된 입금이에요.')
    }
    for (const allocation of allocations) {
      if (allocation.depositId === depositId && allocation.status === 'ACTIVE') {
        cancelAllocationRow(allocation, reason)
      }
    }
    deposit.status = 'CANCELED'
    deposit.canceledAt = nowIso()
    deposit.canceledByUserId = MOCK_ADMIN
    deposit.cancelReason = reason
    refreshDeposit(deposit)
    record(partnerId, 'DEPOSIT', depositId, 'DEPOSIT_CANCELED', {
      fromStatus: 'CONFIRMED',
      toStatus: 'CANCELED',
      reason,
    })
    return depositDetail(deposit)
  },

  async recordRefund(
    partnerId: string,
    depositId: string,
    body: RecordPartnerSettlementRefundBody,
  ): Promise<PartnerSettlementDepositDetail> {
    await delay()
    requirePartner(partnerId)
    const deposit = depositOf(partnerId, depositId)
    if (deposit.status === 'CANCELED') {
      fail(409, 'PARTNER_SETTLEMENT_DEPOSIT_CANCELED', '취소된 입금이에요.')
    }
    if (big(body.krwAmount) > big(deposit.unallocatedKrwAmount)) {
      fail(
        400,
        'PARTNER_SETTLEMENT_REFUND_EXCEEDS_UNALLOCATED',
        '반환 금액이 배분되지 않은 금액보다 커요.',
      )
    }
    deposit.refundedKrwAmount = (
      big(deposit.refundedKrwAmount) + big(body.krwAmount)
    ).toString()
    refunds.push({
      id: nextId('refund'),
      depositId,
      krwAmount: body.krwAmount,
      refundedAt: new Date(body.refundedAt).toISOString(),
      reference: body.reference?.trim() || null,
      reason: body.reason,
      recordedByUserId: MOCK_ADMIN,
      createdAt: nowIso(),
    })
    refreshDeposit(deposit)
    record(partnerId, 'DEPOSIT', depositId, 'DEPOSIT_REFUND_RECORDED', {
      reason: body.reason,
      afterData: { krwAmount: body.krwAmount, reference: body.reference ?? null },
    })
    return depositDetail(deposit)
  },

  async downloadFile(
    partnerId: string,
    depositId: string,
    fileId: string,
  ): Promise<Blob> {
    await delay()
    requirePartner(partnerId)
    depositOf(partnerId, depositId)
    const file = files.find((f) => f.id === fileId && f.depositId === depositId)
    if (!file) {
      fail(404, 'PARTNER_SETTLEMENT_EVIDENCE_NOT_FOUND', '증빙 파일을 찾을 수 없어요.')
    }
    return (
      fileBlobs.get(fileId) ??
      new Blob([`mock evidence: ${file.originalName}`], { type: file.mimeType })
    )
  },

  async cancelAllocation(
    partnerId: string,
    allocationId: string,
    reason: string,
  ): Promise<PartnerSettlementAllocation> {
    await delay()
    requirePartner(partnerId)
    const allocation = allocations.find((a) => a.id === allocationId)
    if (
      !allocation ||
      !statements.some((s) => s.id === allocation.statementId && s.partnerId === partnerId)
    ) {
      fail(404, 'PARTNER_SETTLEMENT_ALLOCATION_NOT_FOUND', '배분을 찾을 수 없어요.')
    }
    if (allocation.status === 'CANCELED') {
      fail(409, 'PARTNER_SETTLEMENT_ALLOCATION_CANCELED', '이미 취소된 배분이에요.')
    }
    cancelAllocationRow(allocation, reason)
    return withNumbers(allocation)
  },
}
