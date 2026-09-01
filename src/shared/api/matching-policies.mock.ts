import { ApiError } from '@/shared/api/types'
import type { PageResult } from '@/shared/api/types'
import type {
  CreateMatchingPolicyBody,
  MatchingPolicy,
  MatchingPolicySearchParams,
} from '@/shared/types/p2p'

let policies: MatchingPolicy[] = [
  {
    id: 'policy-1',
    minSplitRatioBps: 2000,
    buyerPaymentTimeoutSeconds: 300,
    sellerConfirmationTimeoutSeconds: 180,
    maxRematchCount: 3,
    isActive: true,
    effectiveFrom: '2026-08-01T00:00:00+09:00',
    reason: '초기 정책',
    createdByUserId: null,
    createdAt: '2026-08-01T00:00:00+09:00',
  },
]

function delay<T>(value: T, ms = 120): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

export const matchingPoliciesMockApi = {
  getActive() {
    const active = policies.find((row) => row.isActive)
    if (!active) {
      throw new ApiError({
        statusCode: 404,
        code: 'MATCHING_POLICY_NOT_FOUND',
        message: '매칭 정책을 찾을 수 없어요.',
      })
    }
    return delay(active)
  },

  search(params: MatchingPolicySearchParams = {}) {
    const page = params.page ?? 1
    const size = params.size ?? 20
    const start = (page - 1) * size
    const result: PageResult<MatchingPolicy> = {
      items: policies.slice(start, start + size),
      pagination: {
        page,
        size,
        totalItems: policies.length,
        totalPages: Math.max(1, Math.ceil(policies.length / size)),
      },
    }
    return delay(result)
  },

  create(body: CreateMatchingPolicyBody) {
    policies = policies.map((row) => ({ ...row, isActive: false }))
    const created: MatchingPolicy = {
      id: `policy-${policies.length + 1}`,
      minSplitRatioBps: body.minSplitRatioBps,
      buyerPaymentTimeoutSeconds: body.buyerPaymentTimeoutSeconds,
      sellerConfirmationTimeoutSeconds: body.sellerConfirmationTimeoutSeconds,
      maxRematchCount: body.maxRematchCount,
      isActive: true,
      effectiveFrom: body.effectiveFrom,
      reason: body.reason,
      createdByUserId: 'admin-sys',
      createdAt: new Date().toISOString(),
    }
    policies = [created, ...policies]
    return delay(created)
  },
}
