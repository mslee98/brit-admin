import { httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  AdminSupportConversation,
  AdminSupportMessage,
  AssignSupportBody,
  EscalateSupportBody,
  SendSupportMessageBody,
  SupportSearchParams,
} from '@/shared/types/support'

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

export const supportHttpApi = {
  search(params: SupportSearchParams = {}) {
    return httpRequest<PageResult<AdminSupportConversation>>(
      `/admin/support/conversations${buildQuery({
        status: params.status,
        topic: params.topic,
        assignee: params.assignee,
        unassigned: params.unassigned,
        hasTrade: params.hasTrade,
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  getDetail(conversationId: string) {
    return httpRequest<AdminSupportConversation>(
      `/admin/support/conversations/${conversationId}`,
    )
  },

  assign(conversationId: string, body: AssignSupportBody = {}) {
    return httpRequest<AdminSupportConversation>(
      `/admin/support/conversations/${conversationId}/assign`,
      { method: 'POST', body },
    )
  },

  takeover(conversationId: string) {
    return httpRequest<AdminSupportConversation>(
      `/admin/support/conversations/${conversationId}/takeover`,
      { method: 'POST', body: {} },
    )
  },

  hold(conversationId: string) {
    return httpRequest<AdminSupportConversation>(
      `/admin/support/conversations/${conversationId}/hold`,
      { method: 'POST', body: {} },
    )
  },

  close(conversationId: string) {
    return httpRequest<AdminSupportConversation>(
      `/admin/support/conversations/${conversationId}/close`,
      { method: 'POST', body: {} },
    )
  },

  escalate(conversationId: string, body: EscalateSupportBody) {
    return httpRequest<AdminSupportConversation>(
      `/admin/support/conversations/${conversationId}/escalate`,
      { method: 'POST', body },
    )
  },

  listMessages(
    conversationId: string,
    params: { page?: number; size?: number } = {},
  ) {
    return httpRequest<PageResult<AdminSupportMessage>>(
      `/admin/support/conversations/${conversationId}/messages${buildQuery({
        page: params.page,
        size: params.size,
      })}`,
    )
  },

  sendMessage(conversationId: string, body: SendSupportMessageBody) {
    return httpRequest<AdminSupportMessage>(
      `/admin/support/conversations/${conversationId}/messages`,
      { method: 'POST', body },
    )
  },
}
