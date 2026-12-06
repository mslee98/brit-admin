import {
  fromCoinPurchase,
  fromDispute,
  fromInquiry,
  fromBankReviewFull,
  fromReconciliation,
  fromRegistration,
  fromTradeTimeout,
} from '@/features/workbench/workQueueAdapters'
import {
  WORK_QUEUE_WINDOW,
  type WorkQueueFilterType,
  type WorkQueueItem,
} from '@/features/workbench/workQueueTypes'
import { coinsApi } from '@/shared/api/coins'
import { disputesApi } from '@/shared/api/disputes'
import { partnersApi } from '@/shared/api/partners'
import { supportApi } from '@/shared/api/support'
import { tradesApi } from '@/shared/api/trades'
import { approvalsApi, usersApi } from '@/shared/api/users'
import { useQuery } from '@tanstack/react-query'

export type DisputeScope = 'mine' | 'unassigned' | 'all'

export type WorkQueueQueryInput = {
  type: WorkQueueFilterType
  /** dispute 탭만 */
  scope?: DisputeScope
  urgentOnly?: boolean
  page?: number
  keyword?: string
}

function sortByCreatedDesc(items: WorkQueueItem[]): WorkQueueItem[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

async function fetchAllWindow(
  urgentOnly: boolean,
): Promise<{ items: WorkQueueItem[]; bankByAccountId: Record<string, string> }> {
  const size = WORK_QUEUE_WINDOW
  const [
    disputes,
    inquiries,
    registrations,
    banks,
    purchases,
    timeouts,
    recons,
  ] = await Promise.all([
    disputesApi.search({
      size,
      priority: urgentOnly ? 'HIGH' : undefined,
    }),
    supportApi.search({ size }).catch(() => ({ items: [] as never[] })),
    approvalsApi.listPending(1, size),
    usersApi.listBankAccountReviews(1, size),
    coinsApi.listPurchases({ status: 'PENDING', page: 1, size }),
    tradesApi.listTimeouts({ page: 1, size }),
    partnersApi.listReconciliations({ page: 1, size }),
  ])

  const bankByAccountId: Record<string, string> = {}
  const bankItems = (banks.items ?? []).map((row) => {
    bankByAccountId[row.bankAccountId] = row.userId
    return fromBankReviewFull(row)
  })

  let items: WorkQueueItem[] = [
    ...(disputes.items ?? []).map(fromDispute),
    ...(inquiries.items ?? []).map(fromInquiry),
    ...(registrations.items ?? []).map(fromRegistration),
    ...bankItems,
    ...(purchases.items ?? []).map(fromCoinPurchase),
    ...(timeouts.items ?? []).map(fromTradeTimeout),
    ...(recons.items ?? []).map(fromReconciliation),
  ]

  if (urgentOnly) {
    items = items.filter((row) => row.priority === 'HIGH')
  }

  return { items: sortByCreatedDesc(items), bankByAccountId }
}

async function fetchTyped(
  input: WorkQueueQueryInput,
): Promise<{
  items: WorkQueueItem[]
  totalItems: number
  bankByAccountId: Record<string, string>
}> {
  const page = input.page ?? 1
  const size = WORK_QUEUE_WINDOW
  const keyword = input.keyword?.trim() || undefined
  const bankByAccountId: Record<string, string> = {}

  switch (input.type) {
    case 'all': {
      const { items, bankByAccountId: map } = await fetchAllWindow(
        Boolean(input.urgentOnly),
      )
      let filtered = items
      if (keyword) {
        const q = keyword.toLowerCase()
        filtered = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.subjectLabel.toLowerCase().includes(q) ||
            row.statusLabel.toLowerCase().includes(q),
        )
      }
      return {
        items: filtered,
        totalItems: filtered.length,
        bankByAccountId: map,
      }
    }
    case 'dispute': {
      const scope = input.scope ?? 'all'
      const data = await disputesApi.search({
        page,
        size,
        keyword,
        assignee:
          scope === 'unassigned'
            ? 'unassigned'
            : scope === 'mine'
              ? 'me'
              : undefined,
        priority: input.urgentOnly ? 'HIGH' : undefined,
      })
      return {
        items: (data.items ?? []).map(fromDispute),
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'inquiry': {
      const scope = input.scope ?? 'all'
      const data = await supportApi.search({
        page,
        size,
        unassigned: scope === 'unassigned' ? true : undefined,
        assignee: scope === 'mine' ? 'me' : undefined,
      })
      let items = (data.items ?? []).map(fromInquiry)
      if (keyword) {
        const q = keyword.toLowerCase()
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.subjectLabel.toLowerCase().includes(q) ||
            row.statusLabel.toLowerCase().includes(q),
        )
      }
      return {
        items,
        totalItems: keyword ? items.length : data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'registration': {
      const data = await approvalsApi.listPending(page, size)
      let items = (data.items ?? []).map(fromRegistration)
      if (keyword) {
        const q = keyword.toLowerCase()
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.subjectLabel.toLowerCase().includes(q),
        )
      }
      return {
        items,
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'bank': {
      const data = await usersApi.listBankAccountReviews(page, size)
      let items = (data.items ?? []).map((row) => {
        bankByAccountId[row.bankAccountId] = row.userId
        return fromBankReviewFull(row)
      })
      if (keyword) {
        const q = keyword.toLowerCase()
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.subjectLabel.toLowerCase().includes(q),
        )
      }
      return {
        items,
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'purchase': {
      const data = await coinsApi.listPurchases({
        status: 'PENDING',
        page,
        size,
      })
      let items = (data.items ?? []).map(fromCoinPurchase)
      if (keyword) {
        const q = keyword.toLowerCase()
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.subjectLabel.toLowerCase().includes(q),
        )
      }
      return {
        items,
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'timeout': {
      const data = await tradesApi.listTimeouts({ page, size, keyword })
      return {
        items: (data.items ?? []).map(fromTradeTimeout),
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'recon': {
      const data = await partnersApi.listReconciliations({ page, size })
      let items = (data.items ?? []).map(fromReconciliation)
      if (input.urgentOnly) {
        items = items.filter((row) => row.priority === 'HIGH')
      }
      if (keyword) {
        const q = keyword.toLowerCase()
        items = items.filter(
          (row) =>
            row.title.toLowerCase().includes(q) ||
            row.subjectLabel.toLowerCase().includes(q),
        )
      }
      return {
        items,
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
  }
}

export function useWorkQueue(input: WorkQueueQueryInput) {
  return useQuery({
    queryKey: ['work-queue', input],
    queryFn: () => fetchTyped(input),
  })
}

export function getBankUserId(
  item: WorkQueueItem,
  bankByAccountId: Record<string, string>,
): string | null {
  if (item.type !== 'bank') return null
  return item.userId ?? bankByAccountId[item.referenceId] ?? null
}
