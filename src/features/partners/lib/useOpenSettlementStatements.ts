import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { useQuery } from '@tanstack/react-query'

/** 배분 후보 상한 — 입금 대기·일부 입금 상태별로 이만큼씩 */
const OPEN_STATEMENT_LIMIT = 100

/**
 * 입금을 배분할 수 있는 정산서(입금 대기 + 일부 입금), 기간 끝 오래된 순.
 * 입금 등록 Drawer와 입금 상세 Drawer가 같은 캐시를 쓴다.
 */
export function useOpenSettlementStatements(partnerId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...partnerSettlementQueryKey(partnerId), 'open-statements'],
    queryFn: async () => {
      const [issued, partial] = await Promise.all([
        partnerSettlementsApi.listStatements(partnerId, {
          status: 'ISSUED',
          size: OPEN_STATEMENT_LIMIT,
        }),
        partnerSettlementsApi.listStatements(partnerId, {
          status: 'PARTIALLY_PAID',
          size: OPEN_STATEMENT_LIMIT,
        }),
      ])
      return [...issued.items, ...partial.items].sort((a, b) =>
        a.periodEnd.localeCompare(b.periodEnd),
      )
    },
    enabled,
  })
}
