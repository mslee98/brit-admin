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
import type { PageResult } from '@/shared/api/types'
import { approvalsApi, usersApi } from '@/shared/api/users'
import { isSlaOver } from '@/features/workbench/workbenchTypes'
import { useQuery } from '@tanstack/react-query'

/** 대기열 자동 갱신 주기. 분쟁은 소켓으로 즉시 무효화한다. */
export const WORK_QUEUE_REFETCH_MS = 15_000

export type DisputeScope = 'mine' | 'unassigned' | 'all'

export type WorkQueueQueryInput = {
  type: WorkQueueFilterType
  /** dispute 탭만 */
  scope?: DisputeScope
  urgentOnly?: boolean
  page?: number
  keyword?: string
}

/** 운영 대기열 순서 — 긴급 먼저, 그다음 오래 기다린 순. */
function sortForQueue(items: WorkQueueItem[]): WorkQueueItem[] {
  return [...items].sort((a, b) => {
    const aUrgent = a.priority === 'HIGH' ? 0 : 1
    const bUrgent = b.priority === 'HIGH' ? 0 : 1
    if (aUrgent !== bUrgent) return aUrgent - bUrgent
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  })
}

/**
 * 최신순(DESC)으로만 주는 목록 API를 오래된 순 페이지로 읽는다.
 * (분쟁·충전·입금 초과·상담 — 서버 정렬 옵션이 생기면 이 함수를 지운다.)
 *
 * 오래된 순 k페이지 = 최신순 인덱스 [total - k·size, total - (k-1)·size - 1].
 * 이 구간은 최신순 페이지 최대 2개에 걸치므로 받아서 잘라 뒤집는다.
 */
async function fetchOldestFirst<T>(
  fetchPage: (page: number, size: number) => Promise<PageResult<T>>,
  page: number,
  size: number,
): Promise<PageResult<T>> {
  const first = await fetchPage(1, size)
  const total = first.pagination.totalItems
  const pagination = {
    page,
    size,
    totalItems: total,
    totalPages: Math.max(1, Math.ceil(total / size)),
  }
  if (total <= size) {
    return { items: page === 1 ? [...first.items].reverse() : [], pagination }
  }

  const descEnd = total - (page - 1) * size - 1
  if (descEnd < 0) return { items: [], pagination }
  const descStart = Math.max(0, total - page * size)
  const firstDescPage = Math.floor(descStart / size) + 1
  const lastDescPage = Math.floor(descEnd / size) + 1

  const pages: PageResult<T>[] = []
  for (let p = firstDescPage; p <= lastDescPage; p += 1) {
    pages.push(p === 1 ? first : await fetchPage(p, size))
  }
  const rows = pages.flatMap((result) => result.items)
  const offset = (firstDescPage - 1) * size
  const slice = rows.slice(descStart - offset, descEnd - offset + 1)
  return { items: slice.reverse(), pagination }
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
    fetchOldestFirst(
      (p, s) =>
        disputesApi.search({
          page: p,
          size: s,
          priority: urgentOnly ? 'HIGH' : undefined,
        }),
      1,
      size,
    ),
    fetchOldestFirst(
      (p, s) => supportApi.search({ page: p, size: s }),
      1,
      size,
    ).catch(() => ({ items: [] as never[] })),
    approvalsApi.listPending(1, size),
    usersApi.listBankAccountReviews(1, size),
    fetchOldestFirst(
      (p, s) => coinsApi.listPurchases({ status: 'PENDING', page: p, size: s }),
      1,
      size,
    ),
    fetchOldestFirst(
      (p, s) => tradesApi.listTimeouts({ page: p, size: s }),
      1,
      size,
    ),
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

  // '급한 일' 탭: 긴급이거나 SLA를 넘긴 건만. 나머지는 유형 탭에서 처리한다.
  const now = Date.now()
  items = items.filter((row) =>
    urgentOnly
      ? row.priority === 'HIGH'
      : row.priority === 'HIGH' || isSlaOver(row.type, row.createdAt, now),
  )

  return { items: sortForQueue(items), bankByAccountId }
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
      const data = await fetchOldestFirst(
        (p, s) =>
          disputesApi.search({
            page: p,
            size: s,
            keyword,
            assignee:
              scope === 'unassigned'
                ? 'unassigned'
                : scope === 'mine'
                  ? 'me'
                  : undefined,
            priority: input.urgentOnly ? 'HIGH' : undefined,
          }),
        page,
        size,
      )
      return {
        items: (data.items ?? []).map(fromDispute),
        totalItems: data.pagination.totalItems,
        bankByAccountId,
      }
    }
    case 'inquiry': {
      const scope = input.scope ?? 'all'
      const data = await fetchOldestFirst(
        (p, s) =>
          supportApi.search({
            page: p,
            size: s,
            unassigned: scope === 'unassigned' ? true : undefined,
            assignee: scope === 'mine' ? 'me' : undefined,
          }),
        page,
        size,
      )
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
      const data = await fetchOldestFirst(
        (p, s) => coinsApi.listPurchases({ status: 'PENDING', page: p, size: s }),
        page,
        size,
      )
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
      const data = await fetchOldestFirst(
        (p, s) => tradesApi.listTimeouts({ page: p, size: s, keyword }),
        page,
        size,
      )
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
    refetchInterval: WORK_QUEUE_REFETCH_MS,
  })
}

export function getBankUserId(
  item: WorkQueueItem,
  bankByAccountId: Record<string, string>,
): string | null {
  if (item.type !== 'bank') return null
  return item.userId ?? bankByAccountId[item.referenceId] ?? null
}
