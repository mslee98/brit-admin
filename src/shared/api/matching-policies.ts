import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { matchingPoliciesHttpApi } from '@/shared/api/matching-policies.http'
import { matchingPoliciesMockApi } from '@/shared/api/matching-policies.mock'
import type {
  CreateMatchingPolicyBody,
  MatchingPolicySearchParams,
} from '@/shared/types/p2p'

const impl = () =>
  mockApiEnabled() ? matchingPoliciesMockApi : matchingPoliciesHttpApi

export const matchingPoliciesApi = {
  getActive: () => impl().getActive(),
  search: (params?: MatchingPolicySearchParams) => impl().search(params),
  create: (body: CreateMatchingPolicyBody) => impl().create(body),
}
