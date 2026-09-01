import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  CreateMatchingPolicyBody,
  MatchingPolicy,
  MatchingPolicySearchParams,
} from '@/shared/types/p2p'

function buildQuery(params: MatchingPolicySearchParams): string {
  const sp = new URLSearchParams()
  if (params.page) sp.set('page', String(params.page))
  if (params.size) sp.set('size', String(params.size))
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const matchingPoliciesHttpApi = {
  getActive() {
    return httpRequest<MatchingPolicy>('/admin/matching-policies/active')
  },

  search(params: MatchingPolicySearchParams = {}) {
    return httpRequest<PageResult<MatchingPolicy>>(
      `/admin/matching-policies${buildQuery(params)}`,
    )
  },

  create(body: CreateMatchingPolicyBody) {
    return httpRequest<MatchingPolicy>('/admin/matching-policies', {
      method: 'POST',
      body,
    })
  },
}
