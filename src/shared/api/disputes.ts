import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { disputesHttpApi } from '@/shared/api/disputes.http'
import { disputesMockApi } from '@/shared/api/disputes.mock'
import type {
  AssignDisputeBody,
  DisputeSearchParams,
  SendDisputeMessageBody,
} from '@/shared/types/disputes'

const impl = () => (mockApiEnabled() ? disputesMockApi : disputesHttpApi)

export const disputesApi = {
  search: (params?: DisputeSearchParams) => impl().search(params),
  getDetail: (disputeId: string) => impl().getDetail(disputeId),
  assign: (disputeId: string, body?: AssignDisputeBody) =>
    impl().assign(disputeId, body),
  takeover: (disputeId: string) => impl().takeover(disputeId),
  listMessages: (disputeId: string, params?: { page?: number; size?: number }) =>
    impl().listMessages(disputeId, params),
  sendMessage: (disputeId: string, body: SendDisputeMessageBody) =>
    impl().sendMessage(disputeId, body),
  listMacros: () => impl().listMacros(),
  uploadEvidence: (disputeId: string, file: File) =>
    impl().uploadEvidence(disputeId, file),
}
