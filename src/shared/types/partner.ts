export type PartnerStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED'

export type PartnerMemberRole = 'OWNER' | 'MANAGER'

export type PartnerMemberStatus = 'ACTIVE' | 'REMOVED'

export type Partner = {
  id: string
  code: string
  name: string
  status: PartnerStatus
  contactName: string
  contactPhone: string
  contactEmail: string
  contactTelegram: string | null
  memo: string | null
  createdAt: string
  updatedAt: string
}

export type PartnerMember = {
  id: string
  partnerId: string
  userId: string
  loginId: string
  nickname: string | null
  realName: string | null
  role: PartnerMemberRole
  status: PartnerMemberStatus
  joinedAt: string | null
  removedAt: string | null
  createdAt: string
  updatedAt: string
}

export type PartnerSearchParams = {
  keyword?: string
  status?: PartnerStatus | 'ALL'
  page?: number
  size?: number
}

/** Admin 업체 상세 상단 운영 요약 (포털 dashboard와 동일 필드) */
export type PartnerDashboard = {
  partnerId: string
  partnerCode: string
  partnerName: string
  partnerStatus: PartnerStatus
  todayFeeAmount: string
  cumulativeFeeAmount: string
  accruedFeeAmount: string
  todayChargeCount: number
  todayRedeemCount: number
  todayChargeAmount: string
  todayRedeemAmount: string
  activeFeePolicyId: string | null
  activeFeeRateBps: number | null
}

export type CreatePartnerBody = {
  code: string
  name: string
  contactName: string
  contactPhone: string
  contactEmail: string
  contactTelegram?: string | null
  memo?: string | null
  reason?: string
}

export type UpdatePartnerBody = {
  name?: string
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  contactTelegram?: string | null
  memo?: string | null
  reason: string
}

export type AssignPartnerMemberBody = {
  userId: string
  role: PartnerMemberRole
  reason?: string
}

export type UpdatePartnerMemberBody = {
  role: PartnerMemberRole
  reason: string
}

export type PartnerClientEnvironment = 'SANDBOX' | 'PRODUCTION'

export type PartnerClientType = 'SERVER' | 'PUBLIC_SDK'

export type PartnerClientStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED'

export type PartnerClientScopeCode =
  | 'USER_LINK'
  | 'BALANCE_READ'
  | 'EXCHANGE_CHARGE'
  | 'EXCHANGE_REDEEM'
  | 'STATUS_READ'

export type PartnerClient = {
  id: string
  partnerId: string
  clientId: string
  clientType: PartnerClientType
  environment: PartnerClientEnvironment
  name: string
  webhookUrl: string | null
  status: PartnerClientStatus
  scopes: PartnerClientScopeCode[]
  origins: string[]
  hasActiveApiSecret: boolean
  createdAt: string
  updatedAt: string
}

export type PartnerClientIssued = PartnerClient & {
  apiSecretPlaintext: string | null
}

export type CreatePartnerClientBody = {
  environment: PartnerClientEnvironment
  clientType: PartnerClientType
  name: string
  webhookUrl?: string | null
  scopes: PartnerClientScopeCode[]
  origins?: string[]
  reason: string
}

export type UpdatePartnerClientBody = {
  name?: string
  webhookUrl?: string | null
  scopes?: PartnerClientScopeCode[]
  origins?: string[]
  reason: string
}

export type PartnerFeeTarget = 'CHARGE' | 'REDEEM' | 'ALL'

export type FeeRoundingRule = 'FLOOR' | 'ROUND' | 'CEIL'

export type FeeSettlementCycle = 'DAILY' | 'WEEKLY' | 'MONTHLY'

export type PartnerFeePolicy = {
  id: string
  partnerId: string
  feeTarget: PartnerFeeTarget
  feeRateBps: number
  fixedFeeAmount: string
  roundingRule: FeeRoundingRule
  settlementCycle: FeeSettlementCycle
  settlementWeekday: number | null
  paymentDueDays: number
  effectiveFrom: string
  effectiveTo: string | null
  isActive: boolean
  createdByUserId: string
  createdAt: string
  updatedAt: string
}

export type CreatePartnerFeePolicyBody = {
  feeTarget: PartnerFeeTarget
  feeRateBps: number
  fixedFeeAmount?: number
  roundingRule?: FeeRoundingRule
  settlementCycle?: FeeSettlementCycle
  settlementWeekday?: number | null
  paymentDueDays?: number
  effectiveFrom: string
  effectiveTo?: string | null
  isActive?: boolean
  reason?: string
}
