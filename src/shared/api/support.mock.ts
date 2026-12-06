import type { PageResult } from '@/shared/api/types'
import type {
  AdminSupportConversation,
  AdminSupportMessage,
  AssignSupportBody,
  EscalateSupportBody,
  SendSupportMessageBody,
  SupportSearchParams,
} from '@/shared/types/support'

const now = () => new Date().toISOString()

const conversations = new Map<string, AdminSupportConversation>()
const messages = new Map<string, AdminSupportMessage[]>()

function seed() {
  if (conversations.size > 0) return
  const id = 'mock-inquiry-1'
  conversations.set(id, {
    id,
    userId: 'mock-user-1',
    status: 'OPEN',
    opsStatus: 'QUEUED',
    topic: 'account.pin',
    leafId: 'pin-forgot',
    tradeId: null,
    source: 'guide-chat',
    assigneeAdminId: null,
    escalatedDisputeId: null,
    escalatedTo: null,
    canChat: true,
    lastMessageAt: now(),
    createdAt: now(),
    closedAt: null,
    userLoginId: 'demo_user',
    userNickname: '데모',
  })
  messages.set(id, [
    {
      id: 'mock-msg-1',
      authorType: 'USER',
      authorId: 'mock-user-1',
      isInternal: false,
      body: 'PIN을 잊어버렸어요.',
      createdAt: now(),
    },
  ])
}

function pageOf<T>(items: T[], page = 1, size = 20): PageResult<T> {
  const start = (page - 1) * size
  const slice = items.slice(start, start + size)
  return {
    items: slice,
    pagination: {
      page,
      size,
      totalItems: items.length,
      totalPages: Math.ceil(items.length / size) || 0,
    },
  }
}

export const supportMockApi = {
  async search(params: SupportSearchParams = {}) {
    seed()
    let rows = [...conversations.values()].filter((c) => c.status !== 'CLOSED')
    if (params.unassigned) rows = rows.filter((c) => c.assigneeAdminId == null)
    if (params.assignee === 'me') {
      rows = rows.filter((c) => c.assigneeAdminId === 'mock-admin')
    }
    if (params.topic) rows = rows.filter((c) => c.topic === params.topic)
    if (params.hasTrade) rows = rows.filter((c) => c.tradeId != null)
    rows.sort(
      (a, b) =>
        new Date(b.lastMessageAt).getTime() -
        new Date(a.lastMessageAt).getTime(),
    )
    return pageOf(rows, params.page, params.size)
  },

  async getDetail(conversationId: string) {
    seed()
    const row = conversations.get(conversationId)
    if (!row) throw new Error('NOT_FOUND')
    return row
  },

  async assign(conversationId: string, _body: AssignSupportBody = {}) {
    const row = await this.getDetail(conversationId)
    row.assigneeAdminId = 'mock-admin'
    row.status = 'ASSIGNED'
    row.opsStatus = 'IN_PROGRESS'
    return row
  },

  async takeover(conversationId: string) {
    return this.assign(conversationId)
  },

  async hold(conversationId: string) {
    const row = await this.getDetail(conversationId)
    row.opsStatus = 'ON_HOLD'
    return row
  },

  async close(conversationId: string) {
    const row = await this.getDetail(conversationId)
    row.status = 'CLOSED'
    row.opsStatus = 'DONE'
    row.closedAt = now()
    row.canChat = false
    return row
  },

  async escalate(conversationId: string, body: EscalateSupportBody) {
    const row = await this.getDetail(conversationId)
    row.status = 'ESCALATED'
    row.opsStatus = 'WAITING_EXTERNAL'
    row.escalatedTo = body.target
    row.escalatedDisputeId = body.disputeId ?? null
    return row
  },

  async listMessages(
    conversationId: string,
    params: { page?: number; size?: number } = {},
  ) {
    seed()
    return pageOf(messages.get(conversationId) ?? [], params.page, params.size)
  },

  async sendMessage(conversationId: string, body: SendSupportMessageBody) {
    seed()
    const list = messages.get(conversationId) ?? []
    const msg: AdminSupportMessage = {
      id: `mock-msg-${list.length + 1}`,
      authorType: 'ADMIN',
      authorId: 'mock-admin',
      isInternal: body.isInternal === true,
      body: body.body,
      createdAt: now(),
    }
    list.push(msg)
    messages.set(conversationId, list)
    const row = conversations.get(conversationId)
    if (row && !msg.isInternal) {
      row.lastMessageAt = msg.createdAt
      row.status = 'WAITING_USER'
    }
    return msg
  },
}
