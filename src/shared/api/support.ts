import { supportHttpApi } from '@/shared/api/support.http'
import { supportMockApi } from '@/shared/api/support.mock'
import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import type {
  AssignSupportBody,
  EscalateSupportBody,
  SendSupportMessageBody,
  SupportSearchParams,
} from '@/shared/types/support'

const impl = () => (mockApiEnabled() ? supportMockApi : supportHttpApi)

export const supportApi = {
  search: (params?: SupportSearchParams) => impl().search(params),
  getDetail: (conversationId: string) => impl().getDetail(conversationId),
  assign: (conversationId: string, body?: AssignSupportBody) =>
    impl().assign(conversationId, body),
  takeover: (conversationId: string) => impl().takeover(conversationId),
  hold: (conversationId: string) => impl().hold(conversationId),
  close: (conversationId: string) => impl().close(conversationId),
  escalate: (conversationId: string, body: EscalateSupportBody) =>
    impl().escalate(conversationId, body),
  listMessages: (
    conversationId: string,
    params?: { page?: number; size?: number },
  ) => impl().listMessages(conversationId, params),
  sendMessage: (conversationId: string, body: SendSupportMessageBody) =>
    impl().sendMessage(conversationId, body),
}
