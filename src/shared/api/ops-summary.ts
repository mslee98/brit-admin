import { httpRequest } from '@/shared/api/httpClient'
import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import type { AdminOpsSummary } from '@/shared/types/metrics'

const emptySummary = (): AdminOpsSummary => ({
  updatedAt: new Date().toISOString(),
  ongoingTrades: 0,
  openDisputes: 0,
  unassignedDisputes: 0,
  pendingRegistrations: 0,
  pendingCoinPurchases: 0,
  pendingBankAccountChanges: 0,
  reconQueueCount: 0,
  timedOutTrades: 0,
  openInquiries: 0,
})

export const opsSummaryApi = {
  get(): Promise<AdminOpsSummary> {
    if (mockApiEnabled()) {
      // users.mock 시드: user-1 계좌 변경 1건. 실연동은 http /admin/ops-summary
      return Promise.resolve({
        ...emptySummary(),
        pendingBankAccountChanges: 1,
      })
    }
    return httpRequest<AdminOpsSummary>('/admin/ops-summary')
  },
}
