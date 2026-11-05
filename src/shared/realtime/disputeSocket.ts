/**
 * 어드민 분쟁 Socket.IO (namespace /disputes).
 */
import { io, type Socket } from 'socket.io-client'

import { getAccessToken } from '@/shared/auth/session'
import { getApiBaseUrl } from '@/shared/api/httpClient'

export const DISPUTE_WS_EVENTS = {
  JOIN: 'dispute.join',
  LEAVE: 'dispute.leave',
  MESSAGE_CREATED: 'dispute.message.created',
  OPENED: 'dispute.opened',
  UPDATED: 'dispute.updated',
  RESOLVED: 'dispute.resolved',
} as const

export type DisputeRealtimeMessage = {
  id: string
  actionType: 'MESSAGE' | 'INTERNAL_NOTE' | 'EVIDENCE'
  isInternal: boolean
  actorUserId: string | null
  actorRole: 'SYSTEM' | 'BUYER' | 'SELLER' | 'ADMIN'
  body: string
  imageUrl?: string | null
  createdAt: string
}

export type DisputeMessageCreatedPayload = {
  disputeId: string
  message: DisputeRealtimeMessage
}

export type DisputeQueueEventPayload = {
  disputeId: string
  tradeId: string
  status: string
}

function getSocketOrigin(): string {
  return getApiBaseUrl().replace(/\/v1$/, '')
}

let shared: Socket | null = null

export function getAdminDisputeSocket(): Socket {
  if (shared?.connected) return shared
  if (shared) {
    shared.auth = { token: getAccessToken() ?? '' }
    shared.connect()
    return shared
  }
  shared = io(`${getSocketOrigin()}/disputes`, {
    autoConnect: true,
    transports: ['websocket'],
    auth: { token: getAccessToken() ?? '' },
  })
  return shared
}

export function disconnectAdminDisputeSocket(): void {
  if (!shared) return
  shared.disconnect()
  shared = null
}
