import {
  disputeReasonLabel,
  disputeStatusLabel,
} from '@/features/inbox/disputeCopy'
import {
  supportStatusLabel,
  supportTopicLabel,
} from '@/features/inbox/inquiryCopy'
import {
  workItemKey,
  type WorkQueueItem,
} from '@/features/workbench/workQueueTypes'
import type { CoinPurchase } from '@/shared/types/coin'
import type { AdminDisputeListItem } from '@/shared/types/disputes'
import type { AdminTradeListItem } from '@/shared/types/p2p'
import type { ReconciliationQueueItem } from '@/shared/types/partner'
import type { AdminSupportConversation } from '@/shared/types/support'
import type {
  BankAccountReviewListItem,
  UserApprovalListItem,
} from '@/shared/types/user'

export function fromInquiry(row: AdminSupportConversation): WorkQueueItem {
  const who =
    row.userNickname ?? row.userLoginId ?? row.userId.slice(0, 8)
  return {
    key: workItemKey('inquiry', row.id),
    type: 'inquiry',
    referenceId: row.id,
    title: supportTopicLabel(row.topic),
    subjectLabel: `${who}${row.tradeId ? ' · 거래' : ''}`,
    statusLabel: supportStatusLabel(row.status),
    createdAt: row.lastMessageAt || row.createdAt,
    userId: row.userId,
    assigned: row.assigneeAdminId != null,
    capabilities: {
      assignable: true,
      hasConversation: true,
      hasInspector: true,
    },
  }
}

export function fromDispute(row: AdminDisputeListItem): WorkQueueItem {
  return {
    key: workItemKey('dispute', row.id),
    type: 'dispute',
    referenceId: row.id,
    title: disputeReasonLabel(row.reasonCode),
    subjectLabel: `${row.buyer.name} · ${row.disputeNumber}`,
    statusLabel: disputeStatusLabel(row.status),
    createdAt: row.requestedAt,
    amount: row.paymentAmount,
    amountUnit: '원',
    assigned: row.assignedAdminUserId != null,
    priority: row.priority === 'HIGH' ? 'HIGH' : undefined,
    capabilities: {
      assignable: true,
      hasConversation: true,
      hasInspector: true,
    },
  }
}

export function fromRegistration(row: UserApprovalListItem): WorkQueueItem {
  return {
    key: workItemKey('registration', row.id),
    type: 'registration',
    referenceId: row.id,
    title: '신규 사용자 가입 신청',
    subjectLabel: `${row.name} · ${row.loginId}`,
    statusLabel: '승인 대기',
    createdAt: row.registrationSubmittedAt,
    capabilities: {
      assignable: false,
      hasConversation: false,
      hasInspector: false,
    },
  }
}

export function fromBankReview(row: BankAccountReviewListItem): WorkQueueItem {
  return {
    key: workItemKey('bank', row.bankAccountId),
    type: 'bank',
    referenceId: row.bankAccountId,
    title: '은행계좌 변경 신청',
    subjectLabel: `${row.name} · ${row.bankName ?? row.bankCode}`,
    statusLabel: '검토 대기',
    createdAt: row.requestedAt,
    capabilities: {
      assignable: false,
      hasConversation: false,
      hasInspector: false,
    },
  }
}

export function fromBankReviewFull(
  row: BankAccountReviewListItem,
): WorkQueueItem {
  return {
    ...fromBankReview(row),
    userId: row.userId,
  }
}

export function fromCoinPurchase(row: CoinPurchase): WorkQueueItem {
  return {
    key: workItemKey('purchase', row.id),
    type: 'purchase',
    referenceId: row.id,
    title: 'Coin 충전 신청',
    subjectLabel: row.name ?? row.loginId,
    statusLabel: '입금 확인 필요',
    createdAt: row.createdAt,
    userId: row.userId,
    amount: row.amount,
    amountUnit: 'Coin',
    capabilities: {
      assignable: false,
      hasConversation: false,
      hasInspector: false,
    },
  }
}

export function fromTradeTimeout(row: AdminTradeListItem): WorkQueueItem {
  return {
    key: workItemKey('timeout', row.id),
    type: 'timeout',
    referenceId: row.id,
    title: '입금 시간 초과',
    subjectLabel: `${row.buyer.name} · ${row.tradeNumber}`,
    statusLabel: '입금 초과',
    createdAt: row.buyerPaymentDueAt || row.createdAt,
    amount: row.paymentAmount,
    amountUnit: '원',
    capabilities: {
      assignable: false,
      hasConversation: false,
      hasInspector: false,
    },
  }
}

export function fromReconciliation(row: ReconciliationQueueItem): WorkQueueItem {
  return {
    key: workItemKey('recon', row.exchangeId),
    type: 'recon',
    referenceId: row.exchangeId,
    title: '업체 전환 결과 확인 필요',
    subjectLabel: `${row.partnerName} · ${row.exchangeNumber}`,
    statusLabel: '외부 결과 확인',
    createdAt: row.requestedAt,
    amount: row.amount,
    priority: row.priority === 'HIGH' ? 'HIGH' : undefined,
    partnerId: row.partnerId,
    exchangeId: row.exchangeId,
    capabilities: {
      assignable: false,
      hasConversation: false,
      hasInspector: false,
    },
  }
}
