import { ApiError } from '@/shared/api/types'
import type { PageResult } from '@/shared/api/types'
import { delay } from '@/shared/lib/utils'
import type {
  AdminDisputeDetail,
  AdminDisputeListItem,
  AdminDisputeMessage,
  AssignDisputeBody,
  DisputeSearchParams,
  DisputeStatus,
  SendDisputeMessageBody,
} from '@/shared/types/disputes'

const buyer = {
  userId: 'buyer-1',
  loginId: 'buyer01',
  name: '홍길동',
}
const seller = {
  userId: 'seller-1',
  loginId: 'seller01',
  name: '김판매',
}

const now = Date.now()

function iso(offsetMs: number): string {
  return new Date(now + offsetMs).toISOString()
}

const OPEN: DisputeStatus[] = [
  'OPEN_UNASSIGNED',
  'ASSIGNED',
  'IN_REVIEW',
  'EVIDENCE_REQUIRED',
]

let disputes: AdminDisputeDetail[] = [
  {
    id: 'disp-unassigned',
    disputeNumber: 'TD-20260918-000001',
    tradeId: 'trade-disputed',
    tradeNumber: 'TRD-20260818-004',
    status: 'OPEN_UNASSIGNED',
    priority: 'NORMAL',
    reasonCode: 'NOT_RECEIVED',
    buyer,
    seller,
    paymentAmount: '100000',
    coinAmount: '100000',
    assignedAdminUserId: null,
    requestedAt: iso(-20 * 60 * 1000),
    assignedAt: null,
    trade: {
      id: 'trade-disputed',
      tradeNumber: 'TRD-20260818-004',
      status: 'DISPUTED',
      coinAmount: '100000',
      paymentAmount: '100000',
      buyer,
      seller,
      sellerBankAccount: {
        bankCode: '088',
        bankName: '신한은행',
        accountNumber: '110123456789',
        accountNumberMasked: '1101-**-******9',
        holderName: '김판매',
      },
      buyerReportedPaidAt: iso(-4 * 60 * 1000),
      sellerConfirmationDueAt: iso(-30 * 1000),
      events: [
        {
          eventCode: 'DISPUTE_OPENED',
          previousStatus: 'WAITING_SELLER_CONFIRMATION',
          newStatus: 'DISPUTED',
          actorType: 'SELLER',
          actorUserId: seller.userId,
          message: null,
          metadata: { reasonCode: 'NOT_RECEIVED' },
          createdAt: iso(-20 * 60 * 1000),
        },
      ],
    },
  },
  {
    id: 'disp-assigned',
    disputeNumber: 'TD-20260918-000002',
    tradeId: 'trade-disputed-2',
    tradeNumber: 'TRD-20260818-007',
    status: 'ASSIGNED',
    priority: 'HIGH',
    reasonCode: 'SELLER_NO_CONFIRM',
    buyer,
    seller,
    paymentAmount: '200000',
    coinAmount: '200000',
    assignedAdminUserId: 'admin-1',
    requestedAt: iso(-40 * 60 * 1000),
    assignedAt: iso(-10 * 60 * 1000),
    trade: {
      id: 'trade-disputed-2',
      tradeNumber: 'TRD-20260818-007',
      status: 'DISPUTED',
      coinAmount: '200000',
      paymentAmount: '200000',
      buyer,
      seller,
      sellerBankAccount: {
        bankCode: '088',
        bankName: '신한은행',
        accountNumber: '110123456789',
        accountNumberMasked: '1101-**-******9',
        holderName: '김판매',
      },
      buyerReportedPaidAt: iso(-50 * 60 * 1000),
      sellerConfirmationDueAt: iso(-5 * 60 * 1000),
      events: [
        {
          eventCode: 'BUYER_OPENED_DISPUTE',
          previousStatus: 'WAITING_SELLER_CONFIRMATION',
          newStatus: 'DISPUTED',
          actorType: 'BUYER',
          actorUserId: buyer.userId,
          message: null,
          metadata: { reasonCode: 'SELLER_NO_CONFIRM' },
          createdAt: iso(-40 * 60 * 1000),
        },
      ],
    },
  },
  {
    id: 'disp-resolved',
    disputeNumber: 'TD-20260813-000010',
    tradeId: 'trade-done',
    tradeNumber: 'TRD-20260818-005',
    status: 'RESOLVED',
    priority: 'NORMAL',
    reasonCode: 'NOT_RECEIVED',
    buyer,
    seller,
    paymentAmount: '100000',
    coinAmount: '100000',
    assignedAdminUserId: 'admin-1',
    requestedAt: iso(-10 * 24 * 60 * 60 * 1000),
    assignedAt: iso(-10 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000),
    resolution: 'FORCE_COMPLETE',
    resolvedAt: iso(-10 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
    trade: {
      id: 'trade-done',
      tradeNumber: 'TRD-20260818-005',
      status: 'COMPLETED',
      coinAmount: '100000',
      paymentAmount: '100000',
      buyer,
      seller,
      sellerBankAccount: {
        bankCode: '088',
        bankName: '신한은행',
        accountNumber: '110123456789',
        accountNumberMasked: '1101-**-******9',
        holderName: '김판매',
      },
      buyerReportedPaidAt: iso(-10 * 24 * 60 * 60 * 1000),
      sellerConfirmationDueAt: iso(-10 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
      events: [],
    },
  },
  {
    id: 'disp-resolved-cancel',
    disputeNumber: 'TD-20260722-000004',
    tradeId: 'trade-cancel',
    tradeNumber: 'TRD-20260818-006',
    status: 'RESOLVED',
    priority: 'NORMAL',
    reasonCode: 'SELLER_NO_CONFIRM',
    buyer,
    seller,
    paymentAmount: '50000',
    coinAmount: '50000',
    assignedAdminUserId: 'admin-1',
    requestedAt: iso(-32 * 24 * 60 * 60 * 1000),
    assignedAt: iso(-32 * 24 * 60 * 60 * 1000),
    resolution: 'FORCE_CANCEL',
    resolvedAt: iso(-32 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
    trade: {
      id: 'trade-cancel',
      tradeNumber: 'TRD-20260818-006',
      status: 'CANCELLED',
      coinAmount: '50000',
      paymentAmount: '50000',
      buyer,
      seller,
      sellerBankAccount: {
        bankCode: '088',
        bankName: '신한은행',
        accountNumber: '110123456789',
        accountNumberMasked: '1101-**-******9',
        holderName: '김판매',
      },
      buyerReportedPaidAt: iso(-32 * 24 * 60 * 60 * 1000),
      sellerConfirmationDueAt: null,
      events: [],
    },
  },
]

const messagesByDispute = new Map<string, AdminDisputeMessage[]>([
  [
    'disp-assigned',
    [
      {
        id: 'msg-join',
        actionType: 'MESSAGE',
        isInternal: false,
        actorUserId: null,
        actorRole: 'SYSTEM',
        body: '상담원이 합류했어요.',
        createdAt: iso(-10 * 60 * 1000),
      },
      {
        id: 'ev-buyer-1',
        actionType: 'EVIDENCE',
        isInternal: false,
        actorUserId: buyer.userId,
        actorRole: 'BUYER',
        body: '입금증빙.jpg',
        imageUrl: 'https://placehold.co/640x400/png?text=deposit',
        createdAt: iso(-8 * 60 * 1000),
      },
      {
        id: 'ev-admin-1',
        actionType: 'EVIDENCE',
        isInternal: false,
        actorUserId: 'admin-1',
        actorRole: 'ADMIN',
        body: '계좌조회.png',
        imageUrl: 'https://placehold.co/640x400/png?text=bank',
        createdAt: iso(-6 * 60 * 1000),
      },
    ],
  ],
])

function toListItem(row: AdminDisputeDetail): AdminDisputeListItem {
  const { trade: _trade, assignedAt: _assignedAt, ...item } = row
  return item
}

function pushSystemMessage(disputeId: string, body: string) {
  const list = messagesByDispute.get(disputeId) ?? []
  list.push({
    id: `msg-${Date.now()}-${list.length}`,
    actionType: 'MESSAGE',
    isInternal: false,
    actorUserId: null,
    actorRole: 'SYSTEM',
    body,
    createdAt: new Date().toISOString(),
  })
  messagesByDispute.set(disputeId, list)
}

function paginate(
  items: AdminDisputeListItem[],
  page = 1,
  size = 20,
): PageResult<AdminDisputeListItem> {
  const start = (page - 1) * size
  return {
    items: items.slice(start, start + size),
    pagination: {
      page,
      size,
      totalItems: items.length,
      totalPages: size > 0 ? Math.ceil(items.length / size) : 0,
    },
  }
}

export const disputesMockApi = {
  async search(params: DisputeSearchParams = {}) {
    await delay()
    const openDefault = OPEN
    let rows = disputes.filter((row) =>
      params.status
        ? row.status === params.status
        : openDefault.includes(row.status),
    )
    if (params.reasonCode) {
      rows = rows.filter((row) => row.reasonCode === params.reasonCode)
    }
    if (params.priority) {
      rows = rows.filter((row) => row.priority === params.priority)
    }
    if (params.assignee === 'unassigned') {
      rows = rows.filter((row) => row.assignedAdminUserId == null)
    } else if (params.assignee === 'me') {
      rows = rows.filter((row) => row.assignedAdminUserId === 'admin-1')
    } else if (params.assignee) {
      rows = rows.filter((row) => row.assignedAdminUserId === params.assignee)
    }
    const keyword = params.keyword?.trim().toLowerCase()
    if (keyword) {
      rows = rows.filter(
        (row) =>
          row.disputeNumber.toLowerCase().includes(keyword) ||
          row.tradeNumber.toLowerCase().includes(keyword),
      )
    }
    if (params.partyUserId) {
      rows = rows.filter(
        (row) =>
          row.buyer.userId === params.partyUserId ||
          row.seller.userId === params.partyUserId,
      )
    }
    rows = [...rows].sort(
      (a, b) =>
        new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime(),
    )
    return paginate(
      rows.map(toListItem),
      params.page,
      params.size,
    )
  },

  async getDetail(disputeId: string) {
    await delay()
    const found = disputes.find((row) => row.id === disputeId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'TRADE_DISPUTE_NOT_FOUND',
        message: '분쟁을 찾을 수 없어요.',
      })
    }
    return structuredClone(found)
  },

  async assign(disputeId: string, body: AssignDisputeBody = {}) {
    await delay()
    const found = disputes.find((row) => row.id === disputeId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'TRADE_DISPUTE_NOT_FOUND',
        message: '분쟁을 찾을 수 없어요.',
      })
    }
    if (found.status !== 'OPEN_UNASSIGNED') {
      throw new ApiError({
        statusCode: 409,
        code: 'DISPUTE_ALREADY_ASSIGNED',
        message: '이미 담당자가 배정된 분쟁이에요.',
      })
    }
    const assignee = body.adminUserId ?? 'admin-1'
    found.status = 'ASSIGNED'
    found.assignedAdminUserId = assignee
    found.assignedAt = new Date().toISOString()
    pushSystemMessage(found.id, '상담원이 합류했어요.')
    return structuredClone(found)
  },

  async takeover(disputeId: string) {
    await delay()
    const found = disputes.find((row) => row.id === disputeId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'TRADE_DISPUTE_NOT_FOUND',
        message: '분쟁을 찾을 수 없어요.',
      })
    }
    if (found.status === 'RESOLVED' || found.status === 'CANCELLED') {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_DISPUTE_ALREADY_RESOLVED',
        message: '이미 처리된 분쟁이에요.',
      })
    }
    found.assignedAdminUserId = 'admin-1'
    found.assignedAt = new Date().toISOString()
    if (found.status === 'OPEN_UNASSIGNED') {
      found.status = 'ASSIGNED'
    }
    pushSystemMessage(found.id, '상담원이 합류했어요.')
    return structuredClone(found)
  },

  async listMessages(
    disputeId: string,
    params: { page?: number; size?: number } = {},
  ) {
    await delay()
    const found = disputes.find((row) => row.id === disputeId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'TRADE_DISPUTE_NOT_FOUND',
        message: '분쟁을 찾을 수 없어요.',
      })
    }
    const items = [...(messagesByDispute.get(disputeId) ?? [])]
    const page = params.page ?? 1
    const size = params.size ?? 20
    const start = (page - 1) * size
    return {
      items: items.slice(start, start + size).map((row) => structuredClone(row)),
      pagination: {
        page,
        size,
        totalItems: items.length,
        totalPages: size > 0 ? Math.ceil(items.length / size) : 0,
      },
    }
  },

  async sendMessage(disputeId: string, body: SendDisputeMessageBody) {
    await delay()
    const found = disputes.find((row) => row.id === disputeId)
    if (!found) {
      throw new ApiError({
        statusCode: 404,
        code: 'TRADE_DISPUTE_NOT_FOUND',
        message: '분쟁을 찾을 수 없어요.',
      })
    }
    if (found.status === 'RESOLVED' || found.status === 'CANCELLED') {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_DISPUTE_CLOSED',
        message: '종료된 분쟁에는 메시지를 보낼 수 없어요.',
      })
    }
    const isInternal = body.isInternal === true
    if (!isInternal && found.assignedAdminUserId == null) {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_DISPUTE_NOT_ASSIGNED',
        message: '담당자가 배정된 뒤에 메시지를 보낼 수 있어요.',
      })
    }
    if (!isInternal && found.status === 'ASSIGNED') {
      found.status = 'IN_REVIEW'
    }
    const row: AdminDisputeMessage = {
      id: `msg-${Date.now()}`,
      actionType: isInternal ? 'INTERNAL_NOTE' : 'MESSAGE',
      isInternal,
      actorUserId: 'admin-1',
      actorRole: 'ADMIN',
      body: body.body.trim(),
      createdAt: new Date().toISOString(),
    }
    const list = messagesByDispute.get(disputeId) ?? []
    list.push(row)
    messagesByDispute.set(disputeId, list)
    return structuredClone(row)
  },

  async listMacros() {
    await delay(50)
    return {
      items: [
        {
          id: 'greet',
          title: '인사·합류',
          body: '안녕하세요. Brit 분쟁조정팀입니다. 확인을 도와드릴게요.',
          isInternal: false,
        },
        {
          id: 'ask-evidence-buyer',
          title: '구매자 증빙 요청',
          body: '입금 내역 스크린샷(금액·계좌·시각이 보이게)을 채팅에 첨부해 주세요.',
          isInternal: false,
        },
        {
          id: 'ask-evidence-seller',
          title: '판매자 증빙 요청',
          body: '계좌 입금 내역을 확인하신 뒤, 관련 화면을 첨부해 주시면 검토가 빨라져요.',
          isInternal: false,
        },
        {
          id: 'internal-handoff',
          title: '내부·인수인계',
          body: '현재까지 확인: 양측 메시지 확인함. 증빙 대기 중.',
          isInternal: true,
        },
      ],
    }
  },

  async uploadEvidence(disputeId: string, _file: File) {
    await delay(80)
    const found = disputes.find((row) => row.id === disputeId)
    if (!found || found.status === 'RESOLVED' || found.status === 'CANCELLED') {
      throw new ApiError({
        statusCode: 409,
        code: 'TRADE_DISPUTE_CLOSED',
        message: '종료된 분쟁에는 메시지를 보낼 수 없어요.',
      })
    }
    const row: AdminDisputeMessage = {
      id: `ev-${Date.now()}`,
      actionType: 'EVIDENCE',
      isInternal: false,
      actorUserId: 'admin-1',
      actorRole: 'ADMIN',
      body: '이미지를 첨부했어요.',
      imageUrl: 'https://placehold.co/320x200/png',
      createdAt: new Date().toISOString(),
    }
    const list = messagesByDispute.get(disputeId) ?? []
    list.push(row)
    messagesByDispute.set(disputeId, list)
    return structuredClone(row)
  },
}
