import { FILE_REQUEST_TIMEOUT_MS, httpRequest } from '@/shared/api/httpClient'
import type { PageResult } from '@/shared/api/types'
import type {
  ChangePartnerSettlementPolicyBody,
  PartnerSettlementAllocation,
  PartnerSettlementAllocationInput,
  PartnerSettlementDeposit,
  PartnerSettlementDepositDetail,
  PartnerSettlementDepositSearchParams,
  PartnerSettlementPolicy,
  PartnerSettlementStatement,
  PartnerSettlementStatementDetail,
  PartnerSettlementStatementSearchParams,
  RecordPartnerSettlementDepositBody,
  RecordPartnerSettlementRefundBody,
  VoidPartnerSettlementStatementBody,
} from '@/shared/types/partnerSettlement'

function pageQuery(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === 'ALL') continue
    sp.set(key, String(value))
  }
  const q = sp.toString()
  return q ? `?${q}` : ''
}

const base = (partnerId: string) => `/admin/partners/${partnerId}`

export const partnerSettlementsHttpApi = {
  getPolicy(partnerId: string) {
    return httpRequest<PartnerSettlementPolicy>(
      `${base(partnerId)}/settlement-policy`,
    )
  },

  listPolicyHistory(partnerId: string) {
    return httpRequest<PartnerSettlementPolicy[]>(
      `${base(partnerId)}/settlement-policy/history`,
    )
  },

  changePolicy(partnerId: string, body: ChangePartnerSettlementPolicyBody) {
    return httpRequest<PartnerSettlementPolicy>(
      `${base(partnerId)}/settlement-policy`,
      { method: 'PUT', body },
    )
  },

  listStatements(
    partnerId: string,
    params: PartnerSettlementStatementSearchParams = {},
  ) {
    return httpRequest<PageResult<PartnerSettlementStatement>>(
      `${base(partnerId)}/settlement-statements${pageQuery(params)}`,
    )
  },

  createStatement(partnerId: string, periodEnd: string) {
    return httpRequest<PartnerSettlementStatement>(
      `${base(partnerId)}/settlement-statements`,
      { method: 'POST', body: { periodEnd } },
    )
  },

  getStatement(partnerId: string, statementId: string) {
    return httpRequest<PartnerSettlementStatementDetail>(
      `${base(partnerId)}/settlement-statements/${statementId}`,
    )
  },

  voidStatement(
    partnerId: string,
    statementId: string,
    body: VoidPartnerSettlementStatementBody,
  ) {
    return httpRequest<PartnerSettlementStatement>(
      `${base(partnerId)}/settlement-statements/${statementId}/void`,
      { method: 'POST', body },
    )
  },

  listDeposits(
    partnerId: string,
    params: PartnerSettlementDepositSearchParams = {},
  ) {
    return httpRequest<PageResult<PartnerSettlementDeposit>>(
      `${base(partnerId)}/settlement-deposits${pageQuery(params)}`,
    )
  },

  recordDeposit(
    partnerId: string,
    body: RecordPartnerSettlementDepositBody,
    idempotencyKey: string,
  ) {
    return httpRequest<PartnerSettlementDepositDetail>(
      `${base(partnerId)}/settlement-deposits`,
      {
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      },
    )
  },

  getDeposit(partnerId: string, depositId: string) {
    return httpRequest<PartnerSettlementDepositDetail>(
      `${base(partnerId)}/settlement-deposits/${depositId}`,
    )
  },

  allocate(
    partnerId: string,
    depositId: string,
    allocations: PartnerSettlementAllocationInput[],
  ) {
    return httpRequest<PartnerSettlementDepositDetail>(
      `${base(partnerId)}/settlement-deposits/${depositId}/allocations`,
      { method: 'POST', body: { allocations } },
    )
  },

  attachFiles(partnerId: string, depositId: string, files: File[]) {
    const form = new FormData()
    for (const file of files) form.append('files', file)
    return httpRequest<PartnerSettlementDepositDetail>(
      `${base(partnerId)}/settlement-deposits/${depositId}/files`,
      { method: 'POST', body: form, timeoutMs: FILE_REQUEST_TIMEOUT_MS },
    )
  },

  /** 비공개 증빙 — 인증 붙여 Blob으로 받는다 */
  downloadFile(partnerId: string, depositId: string, fileId: string) {
    return httpRequest<Blob>(
      `${base(partnerId)}/settlement-deposits/${depositId}/files/${fileId}`,
      { responseType: 'blob', timeoutMs: FILE_REQUEST_TIMEOUT_MS },
    )
  },

  cancelDeposit(partnerId: string, depositId: string, reason: string) {
    return httpRequest<PartnerSettlementDepositDetail>(
      `${base(partnerId)}/settlement-deposits/${depositId}/cancel`,
      { method: 'POST', body: { reason } },
    )
  },

  recordRefund(
    partnerId: string,
    depositId: string,
    body: RecordPartnerSettlementRefundBody,
  ) {
    return httpRequest<PartnerSettlementDepositDetail>(
      `${base(partnerId)}/settlement-deposits/${depositId}/refunds`,
      { method: 'POST', body },
    )
  },

  cancelAllocation(partnerId: string, allocationId: string, reason: string) {
    return httpRequest<PartnerSettlementAllocation>(
      `${base(partnerId)}/settlement-allocations/${allocationId}/cancel`,
      { method: 'POST', body: { reason } },
    )
  },
}
