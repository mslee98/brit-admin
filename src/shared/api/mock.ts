import {
  mockConversations,
  mockCsKpis,
  mockCustomers,
  mockMacros,
  mockMessages,
  mockRolePermissions,
  mockTags,
} from '@/mocks/data'
import type { Conversation, Message } from '@/shared/types/chat'
import type { CsMetricsSummary } from '@/shared/types/metrics'
import type { Macro, RolePermission, Tag } from '@/shared/types/ops'
import type { Customer, UserStatus } from '@/shared/types/user'
import { delay } from '@/shared/lib/utils'

let conversations = structuredClone(mockConversations)
let messages = structuredClone(mockMessages)
let customers = structuredClone(mockCustomers)
let macros = structuredClone(mockMacros)
let tags = structuredClone(mockTags)
let rolePermissions = structuredClone(mockRolePermissions)

const MACROS_KEY = 'brit_admin_macros'
const TAGS_KEY = 'brit_admin_tags'
const ROLES_KEY = 'brit_admin_roles'

function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function persist(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

macros = loadPersisted(MACROS_KEY, macros)
tags = loadPersisted(TAGS_KEY, tags)
rolePermissions = loadPersisted(ROLES_KEY, rolePermissions)

export type CustomerListParams = {
  q?: string
  status?: UserStatus | 'ALL'
}

export const customersApi = {
  async list(params: CustomerListParams = {}): Promise<Customer[]> {
    await delay()
    const q = params.q?.trim().toLowerCase() ?? ''
    const status = params.status ?? 'ALL'
    return customers.filter((c) => {
      const matchStatus = status === 'ALL' || c.status === status
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.nickname.toLowerCase().includes(q) ||
        c.loginId.toLowerCase().includes(q)
      return matchStatus && matchQ
    })
  },

  async get(id: string): Promise<Customer | null> {
    await delay()
    return customers.find((c) => c.id === id) ?? null
  },

  async updateMemo(id: string, memo: string): Promise<Customer> {
    await delay()
    const idx = customers.findIndex((c) => c.id === id)
    if (idx < 0) throw new Error('Customer not found')
    customers[idx] = { ...customers[idx], memo }
    return customers[idx]
  },

  async setTags(id: string, tagIds: string[]): Promise<Customer> {
    await delay()
    const idx = customers.findIndex((c) => c.id === id)
    if (idx < 0) throw new Error('Customer not found')
    customers[idx] = { ...customers[idx], tagIds }
    return customers[idx]
  },
}

export type InboxFilter = {
  status?: Conversation['status'] | 'ALL'
  mineOnly?: boolean
  unreadOnly?: boolean
  assigneeId?: string
}

export const inboxApi = {
  async listConversations(filter: InboxFilter = {}): Promise<Conversation[]> {
    await delay()
    const status = filter.status ?? 'ALL'
    return conversations
      .filter((c) => {
        const matchStatus = status === 'ALL' || c.status === status
        const matchMine = !filter.mineOnly || c.assigneeId === filter.assigneeId
        const matchUnread = !filter.unreadOnly || c.unreadCount > 0
        return matchStatus && matchMine && matchUnread
      })
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime(),
      )
  },

  async getConversation(id: string): Promise<Conversation | null> {
    await delay()
    return conversations.find((c) => c.id === id) ?? null
  },

  async listMessages(conversationId: string): Promise<Message[]> {
    await delay()
    return messages
      .filter((m) => m.conversationId === conversationId)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
  },

  async sendMessage(
    conversationId: string,
    body: string,
  ): Promise<Message> {
    await delay(120)
    const msg: Message = {
      id: `msg-${Date.now()}`,
      conversationId,
      sender: 'agent',
      body,
      createdAt: new Date().toISOString(),
    }
    messages = [...messages, msg]
    conversations = conversations.map((c) =>
      c.id === conversationId
        ? {
            ...c,
            lastMessageAt: msg.createdAt,
            lastMessagePreview: body,
            unreadCount: 0,
            status: c.status === 'done' ? 'open' : c.status,
          }
        : c,
    )
    return msg
  },

  async markRead(conversationId: string): Promise<void> {
    await delay(50)
    conversations = conversations.map((c) =>
      c.id === conversationId ? { ...c, unreadCount: 0 } : c,
    )
  },

  async listByCustomer(customerId: string): Promise<Conversation[]> {
    await delay()
    return conversations
      .filter((c) => c.customerId === customerId)
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime(),
      )
  },
}

export const opsApi = {
  async listMacros(): Promise<Macro[]> {
    await delay()
    return [...macros].sort((a, b) => a.title.localeCompare(b.title, 'ko'))
  },

  async saveMacro(input: Omit<Macro, 'updatedAt'> & { updatedAt?: string }): Promise<Macro> {
    await delay()
    const item: Macro = {
      ...input,
      updatedAt: new Date().toISOString(),
    }
    const idx = macros.findIndex((m) => m.id === item.id)
    if (idx >= 0) macros[idx] = item
    else macros = [...macros, item]
    persist(MACROS_KEY, macros)
    return item
  },

  async deleteMacro(id: string): Promise<void> {
    await delay()
    macros = macros.filter((m) => m.id !== id)
    persist(MACROS_KEY, macros)
  },

  async listTags(): Promise<Tag[]> {
    await delay()
    return [...tags]
  },

  async saveTag(tag: Tag): Promise<Tag> {
    await delay()
    const idx = tags.findIndex((t) => t.id === tag.id)
    if (idx >= 0) tags[idx] = tag
    else tags = [...tags, tag]
    persist(TAGS_KEY, tags)
    return tag
  },

  async deleteTag(id: string): Promise<void> {
    await delay()
    tags = tags.filter((t) => t.id !== id)
    persist(TAGS_KEY, tags)
  },

  async listRolePermissions(): Promise<RolePermission[]> {
    await delay()
    return structuredClone(rolePermissions)
  },

  async setPermission(
    role: RolePermission['role'],
    key: keyof RolePermission['permissions'],
    value: boolean,
  ): Promise<RolePermission[]> {
    await delay()
    rolePermissions = rolePermissions.map((r) =>
      r.role === role
        ? { ...r, permissions: { ...r.permissions, [key]: value } }
        : r,
    )
    persist(ROLES_KEY, rolePermissions)
    return structuredClone(rolePermissions)
  },
}

export const metricsApi = {
  async getSummary(): Promise<CsMetricsSummary> {
    await delay(80)
    const openInbox = conversations.filter(
      (c) => c.status === 'open' || c.status === 'pending',
    ).length
    const unassigned = conversations.filter(
      (c) => c.assigneeId === null && c.status !== 'done',
    ).length

    return {
      updatedAt: new Date().toISOString(),
      metrics: [
        {
          id: 'matching',
          label: '진행 매칭',
          value: mockCsKpis.matchingCount,
          tone: 'brand',
        },
        {
          id: 'dispute',
          label: '분쟁',
          value: mockCsKpis.disputeCount,
          tone: mockCsKpis.disputeCount > 0 ? 'danger' : 'neutral',
        },
        {
          id: 'cs-intake',
          label: '고객센터 접수',
          value: openInbox,
          tone: openInbox > 0 ? 'warning' : 'neutral',
          href: '/inbox',
        },
        {
          id: 'unassigned',
          label: '미배정',
          value: unassigned,
          tone: unassigned > 0 ? 'warning' : 'neutral',
          href: '/inbox',
        },
      ],
    }
  },
}

/** Placeholder for future brit-api JWT HTTP client */
export const httpApi = {
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/v1',
}
