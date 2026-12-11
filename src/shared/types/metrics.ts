/** CS operations KPIs shown in the global header (admin-only until brit-api exists) */

export type CsMetricTone = 'neutral' | 'brand' | 'warning' | 'danger'

export type CsMetric = {
  id: string
  label: string
  value: number
  tone: CsMetricTone
  /** Optional deep-link when clicking the metric */
  href?: string
}

export type CsMetricsSummary = {
  updatedAt: string
  metrics: CsMetric[]
}

export type AdminOpsSummary = {
  updatedAt: string
  ongoingTrades: number
  openDisputes: number
  unassignedDisputes: number
  pendingRegistrations: number
  pendingCoinPurchases: number
  pendingBankAccountChanges: number
  reconQueueCount: number
  timedOutTrades: number
  /** 종료되지 않은 고객센터 상담 수 */
  openInquiries: number
}
