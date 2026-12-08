import { formatOpsCount, formatOpsNumber } from '@/features/users/lib/opsFormat'
import type { UserOpsSnapshot } from '@/shared/types/user'

/** 정지·탈퇴 영향 범위 — 운영 스냅샷이 샘플이면 수치에 표시가 붙는다 */
export function userImpactItems(opsSnapshot: UserOpsSnapshot | undefined) {
  const provisional = Boolean(opsSnapshot?.provisional)
  return [
    {
      label: '진행 거래',
      value: formatOpsCount(opsSnapshot?.ongoingTrades, '건', provisional),
    },
    {
      label: '잠긴 Coin',
      value: formatOpsNumber(opsSnapshot?.lockedCoin, 'Coin', provisional),
    },
    {
      label: '진행 분쟁',
      value: formatOpsCount(opsSnapshot?.ongoingDisputes, '건', provisional),
    },
    {
      label: '로그인 기기',
      value: formatOpsCount(opsSnapshot?.activeSessions, '대', provisional),
    },
  ]
}
