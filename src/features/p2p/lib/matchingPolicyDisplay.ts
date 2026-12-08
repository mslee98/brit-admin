import { formatSeconds, formatSplitRatio } from '@/features/p2p/lib/p2pCopy'
import type { MatchingPolicy } from '@/shared/types/p2p'

type PolicyValueKey =
  | 'minSplitRatioBps'
  | 'buyerPaymentTimeoutSeconds'
  | 'sellerConfirmationTimeoutSeconds'
  | 'maxRematchCount'

/** 매칭 정책의 값 항목 — 현재 정책·버전 패널·변경 비교가 같은 라벨과 표기를 쓴다 */
export const POLICY_VALUE_FIELDS: Array<{
  key: PolicyValueKey
  label: string
  format: (policy: MatchingPolicy) => string
}> = [
  {
    key: 'minSplitRatioBps',
    label: '최소 분할',
    format: (p) => formatSplitRatio(p.minSplitRatioBps),
  },
  {
    key: 'buyerPaymentTimeoutSeconds',
    label: '입금 제한',
    format: (p) => formatSeconds(p.buyerPaymentTimeoutSeconds),
  },
  {
    key: 'sellerConfirmationTimeoutSeconds',
    label: '확인 제한',
    format: (p) => formatSeconds(p.sellerConfirmationTimeoutSeconds),
  },
  {
    key: 'maxRematchCount',
    label: '최대 재매칭',
    format: (p) => `${p.maxRematchCount}회`,
  },
]

export type PolicyChange = { label: string; before: string; after: string }

/** 직전 버전에서 바뀐 값만 */
export function policyChanges(
  policy: MatchingPolicy,
  previous: MatchingPolicy,
): PolicyChange[] {
  return POLICY_VALUE_FIELDS.filter(
    (field) => policy[field.key] !== previous[field.key],
  ).map((field) => ({
    label: field.label,
    before: field.format(previous),
    after: field.format(policy),
  }))
}
