import { FILE_REQUEST_TIMEOUT_MS, httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminDisputeDetail,
  AdminDisputeListItem,
  AdminDisputeMessage,
  AssignDisputeBody,
  DisputeSearchParams,
  SendDisputeMessageBody,
} from '@/shared/types/disputes'

function buildQuery(
  params: Record<string, string | number | boolean | undefined>,
): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    sp.set(key, String(value))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

export const disputesHttpApi = {
  search(params: DisputeSearchParams = {}) {
    return httpRequest<PageResult<AdminDisputeListItem>>(
      `/admin/disputes${buildQuery({
        status: params.status,
        reasonCode: params.reasonCode,
        priority: params.priority,
        assignee: params.assignee,
        keyword: params.keyword?.trim(),
        partyUserId: params.partyUserId,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  getDetail(disputeId: string) {
    return httpRequest<AdminDisputeDetail>(`/admin/disputes/${disputeId}`)
  },

  assign(disputeId: string, body: AssignDisputeBody = {}) {
    return httpRequest<AdminDisputeDetail>(
      `/admin/disputes/${disputeId}/assign`,
      { method: 'POST', body },
    )
  },

  takeover(disputeId: string) {
    return httpRequest<AdminDisputeDetail>(
      `/admin/disputes/${disputeId}/takeover`,
      { method: 'POST', body: {} },
    )
  },

  listMessages(disputeId: string, params: { page?: number; size?: number } = {}) {
    return httpRequest<PageResult<AdminDisputeMessage>>(
      `/admin/disputes/${disputeId}/messages${buildQuery({
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  sendMessage(disputeId: string, body: SendDisputeMessageBody) {
    return httpRequest<AdminDisputeMessage>(
      `/admin/disputes/${disputeId}/messages`,
      { method: 'POST', body },
    )
  },

  listMacros() {
    return httpRequest<{ items: import('@/shared/types/disputes').DisputeMacro[] }>(
      `/admin/disputes/macros`,
    )
  },

  uploadEvidence(disputeId: string, file: File) {
    const form = new FormData()
    form.append('file', file)
    return httpRequest<AdminDisputeMessage>(
      `/admin/disputes/${disputeId}/evidence`,
      { method: 'POST', body: form, timeoutMs: FILE_REQUEST_TIMEOUT_MS },
    )
  },
}
