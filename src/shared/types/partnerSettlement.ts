import type { PartnerExchangeType } from '@/shared/types/partner'

/** brit-api `p0-partner-admin-onboarding.md` §3.1 (AD-7 B) */

export type PartnerSettlementCycle =
  | 'DAILY'
  | 'WEEKLY'
  | 'MONTHLY'
  | 'EVERY_N_DAYS'
  | 'MANUAL'

export type PartnerSettlementPolicySource = 'DEFAULT' | 'MIGRATED' | 'ADMIN'

export type PartnerSettlementStatementStatus =
  | 'ISSUED'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'VOID'

/** INITIAL = 정산 적용 전 미정산 수수료를 따로 묶은 최초 정산 */
export type PartnerSettlementGenerationType = 'SCHEDULED' | 'MANUAL' | 'INITIAL'

export type PartnerSettlementVoidReason =
  | 'DUPLICATE'
  | 'WRONG_PERIOD'
  | 'WRONG_AMOUNT'
  | 'OTHER'

export type PartnerSettlementDepositMethod = 'USDT' | 'BANK_TRANSFER'

export type PartnerSettlementDepositStatus = 'CONFIRMED' | 'CANCELED'

export type PartnerSettlementDepositSource = 'MANUAL' | 'BANK_API' | 'CHAIN_API'

export type UsdtNetwork =
  | 'TRON_TRC20'
  | 'ETHEREUM_ERC20'
  | 'BSC_BEP20'
  | 'POLYGON'

export type PartnerSettlementAllocationStatus = 'ACTIVE' | 'CANCELED'

export type PartnerSettlementEntityType =
  | 'POLICY'
  | 'STATEMENT'
  | 'DEPOSIT'
  | 'ALLOCATION'

export type PartnerSettlementEventAction =
  | 'POLICY_CHANGED'
  | 'STATEMENT_CREATED'
  | 'STATEMENT_STATUS_CHANGED'
  | 'STATEMENT_VOIDED'
  | 'DEPOSIT_RECORDED'
  | 'DEPOSIT_CANCELED'
  | 'DEPOSIT_REFUND_RECORDED'
  | 'DEPOSIT_FILE_ATTACHED'
  | 'ALLOCATION_CREATED'
  | 'ALLOCATION_CANCELED'

export type PartnerSettlementPolicy = {
  id: string
  partnerId: string
  cycle: PartnerSettlementCycle
  weekday: number | null
  monthDay: number | null
  intervalDays: number | null
  anchorDate: string | null
  cutoffHour: number
  paymentDueDays: number
  source: PartnerSettlementPolicySource
  isCurrent: boolean
  requiresReview: boolean
  reviewNote: string | null
  reason: string | null
  createdByUserId: string | null
  createdAt: string
}

export type ChangePartnerSettlementPolicyBody = {
  cycle: PartnerSettlementCycle
  weekday?: number | null
  monthDay?: number | null
  intervalDays?: number | null
  anchorDate?: string | null
  cutoffHour: number
  paymentDueDays: number
  reason: string
}

export type PartnerSettlementStatement = {
  id: string
  statementNumber: string
  partnerId: string
  settlementPolicyId: string
  policySnapshot: Record<string, unknown>
  periodStart: string
  /** 제외 경계 */
  periodEnd: string
  /** 실제 입금 기한 — 늦게 발행했으면 원래 기한보다 뒤 */
  dueAt: string
  /** 원래 입금 기한 = 기간 끝 + 입금 기한 일수 */
  originalDueAt: string
  generationType: PartnerSettlementGenerationType
  currentCount: number
  currentAmount: string
  carriedCount: number
  carriedAmount: string
  totalAmount: string
  paidAmount: string
  outstandingAmount: string
  status: PartnerSettlementStatementStatus
  isOverdue: boolean
  paidAt: string | null
  voidedAt: string | null
  voidedByUserId: string | null
  voidReasonCode: PartnerSettlementVoidReason | null
  voidReason: string | null
  createdByUserId: string | null
  createdAt: string
}

export type PartnerSettlementStatementItem = {
  id: string
  accrualId: string
  partnerExchangeId: string
  exchangeNumber: string | null
  exchangeType: PartnerExchangeType
  feeAmount: string
  accruedAt: string
  isCarriedOver: boolean
  releasedAt: string | null
}

export type PartnerSettlementAllocation = {
  id: string
  depositId: string
  depositNumber: string | null
  statementId: string
  statementNumber: string | null
  krwAmount: string
  status: PartnerSettlementAllocationStatus
  createdByUserId: string
  createdAt: string
  canceledAt: string | null
  canceledByUserId: string | null
  cancelReason: string | null
}

export type PartnerSettlementEvent = {
  id: string
  entityType: PartnerSettlementEntityType
  entityId: string
  action: PartnerSettlementEventAction
  fromStatus: string | null
  toStatus: string | null
  beforeData: Record<string, unknown> | null
  afterData: Record<string, unknown> | null
  reason: string | null
  /** 스케줄러면 null */
  actorUserId: string | null
  createdAt: string
}

export type PartnerSettlementStatementDetail = PartnerSettlementStatement & {
  items: PartnerSettlementStatementItem[]
  allocations: PartnerSettlementAllocation[]
  events: PartnerSettlementEvent[]
}

export type PartnerSettlementDepositFile = {
  id: string
  /** 관리자 다운로드 API 경로 (`/v1` 뒤, 인증 필요). 공개 URL이 아니라 `downloadFile`로 받는다 */
  url: string
  mimeType: string
  originalName: string
  sizeBytes: number
  uploadedByUserId: string
  createdAt: string
}

export type PartnerSettlementDeposit = {
  id: string
  depositNumber: string
  partnerId: string
  method: PartnerSettlementDepositMethod
  source: PartnerSettlementDepositSource
  externalReference: string | null
  /** 정산에 인정하는 원화 금액 */
  krwAmount: string
  depositedAt: string
  network: UsdtNetwork | null
  txHash: string | null
  eventIndex: number | null
  assetAmount: string | null
  fromAddress: string | null
  toAddress: string | null
  exchangeRate: string | null
  depositorName: string | null
  bankTransactionId: string | null
  memo: string | null
  status: PartnerSettlementDepositStatus
  allocatedKrwAmount: string
  refundedKrwAmount: string
  /** 배분·반환되지 않은 금액 (초과 입금 포함). 취소면 0 */
  unallocatedKrwAmount: string
  recordedByUserId: string
  canceledAt: string | null
  canceledByUserId: string | null
  cancelReason: string | null
  createdAt: string
}

/** 실제 자금 반환 1건 */
export type PartnerSettlementRefund = {
  id: string
  krwAmount: string
  refundedAt: string
  /** 송금 식별값 */
  reference: string | null
  reason: string
  recordedByUserId: string
  createdAt: string
}

export type PartnerSettlementDepositDetail = PartnerSettlementDeposit & {
  files: PartnerSettlementDepositFile[]
  allocations: PartnerSettlementAllocation[]
  refunds: PartnerSettlementRefund[]
  events: PartnerSettlementEvent[]
}

export type PartnerSettlementStatementSearchParams = {
  page?: number
  size?: number
  status?: PartnerSettlementStatementStatus | 'ALL'
}

export type PartnerSettlementDepositSearchParams = {
  page?: number
  size?: number
  status?: PartnerSettlementDepositStatus | 'ALL'
  method?: PartnerSettlementDepositMethod | 'ALL'
}

export type PartnerSettlementAllocationInput = {
  statementId: string
  krwAmount: string
}

export type RecordPartnerSettlementDepositBody = {
  method: PartnerSettlementDepositMethod
  depositedAt: string
  /** BANK_TRANSFER 필수. USDT면 서버가 계산(보내면 일치해야 함) */
  krwAmount?: string
  network?: UsdtNetwork
  txHash?: string
  eventIndex?: number
  assetAmount?: string
  fromAddress?: string
  toAddress?: string
  exchangeRate?: string
  depositorName?: string
  bankTransactionId?: string
  memo?: string
  allocations?: PartnerSettlementAllocationInput[]
}

export type VoidPartnerSettlementStatementBody = {
  reasonCode: PartnerSettlementVoidReason
  reason: string
}

export type RecordPartnerSettlementRefundBody = {
  krwAmount: string
  refundedAt: string
  reference?: string
  reason: string
}
