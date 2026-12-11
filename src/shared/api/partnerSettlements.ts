import { useMockApi as mockApiEnabled } from '@/shared/api/types'
import { partnerSettlementsHttpApi } from '@/shared/api/partnerSettlements.http'
import { partnerSettlementsMockApi } from '@/shared/api/partnerSettlements.mock'
import type {
  ChangePartnerSettlementPolicyBody,
  PartnerSettlementAllocationInput,
  PartnerSettlementDepositSearchParams,
  PartnerSettlementStatementSearchParams,
  RecordPartnerSettlementDepositBody,
  RecordPartnerSettlementRefundBody,
  VoidPartnerSettlementStatementBody,
} from '@/shared/types/partnerSettlement'

const impl = () =>
  mockApiEnabled() ? partnerSettlementsMockApi : partnerSettlementsHttpApi

/** 업체 정산 (AD-7 B) — 정책 · 정산서 · 입금 · 배분 */
export const partnerSettlementsApi = {
  getPolicy: (partnerId: string) => impl().getPolicy(partnerId),
  listPolicyHistory: (partnerId: string) => impl().listPolicyHistory(partnerId),
  changePolicy: (partnerId: string, body: ChangePartnerSettlementPolicyBody) =>
    impl().changePolicy(partnerId, body),
  listStatements: (
    partnerId: string,
    params?: PartnerSettlementStatementSearchParams,
  ) => impl().listStatements(partnerId, params),
  createStatement: (partnerId: string, periodEnd: string) =>
    impl().createStatement(partnerId, periodEnd),
  getStatement: (partnerId: string, statementId: string) =>
    impl().getStatement(partnerId, statementId),
  voidStatement: (
    partnerId: string,
    statementId: string,
    body: VoidPartnerSettlementStatementBody,
  ) => impl().voidStatement(partnerId, statementId, body),
  listDeposits: (
    partnerId: string,
    params?: PartnerSettlementDepositSearchParams,
  ) => impl().listDeposits(partnerId, params),
  recordDeposit: (
    partnerId: string,
    body: RecordPartnerSettlementDepositBody,
    idempotencyKey: string,
  ) => impl().recordDeposit(partnerId, body, idempotencyKey),
  getDeposit: (partnerId: string, depositId: string) =>
    impl().getDeposit(partnerId, depositId),
  allocate: (
    partnerId: string,
    depositId: string,
    allocations: PartnerSettlementAllocationInput[],
  ) => impl().allocate(partnerId, depositId, allocations),
  attachFiles: (partnerId: string, depositId: string, files: File[]) =>
    impl().attachFiles(partnerId, depositId, files),
  downloadFile: (partnerId: string, depositId: string, fileId: string) =>
    impl().downloadFile(partnerId, depositId, fileId),
  cancelDeposit: (partnerId: string, depositId: string, reason: string) =>
    impl().cancelDeposit(partnerId, depositId, reason),
  recordRefund: (
    partnerId: string,
    depositId: string,
    body: RecordPartnerSettlementRefundBody,
  ) => impl().recordRefund(partnerId, depositId, body),
  cancelAllocation: (partnerId: string, allocationId: string, reason: string) =>
    impl().cancelAllocation(partnerId, allocationId, reason),
}

/** 정산 화면이 바뀐 뒤 같이 새로 읽을 쿼리 */
export const partnerSettlementQueryKey = (partnerId: string) =>
  ['partner-settlement', partnerId] as const
