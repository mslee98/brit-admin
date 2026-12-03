import type { ReasonFieldValue } from '@/design-system'
import type { UserBankAccountStatus } from '@/shared/types/user'

export const BANK_CHANGE_REASON_CATEGORIES = [
  { value: 'IDENTITY', label: '신원·예금주' },
  { value: 'OPS', label: '운영' },
  { value: 'OTHER', label: '기타' },
]

export const EMPTY_BANK_CHANGE_REASON: ReasonFieldValue = {
  category: 'IDENTITY',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export const bankChangeLabels = {
  pageTitle: '계좌 변경',
  pageDescription: 'ACTIVE 사용자가 신청한 출금 계좌 변경을 심사해요.',
  metricPending: '승인 대기',
  filterPlaceholder: '이름·아이디·계좌 끝자리',
  colUser: '사용자',
  colPendingAccount: '신청 계좌',
  colActiveAccount: '현재 계좌',
  colRequestedAt: '신청',
  colAction: '처리',
  reviewCta: '심사',
  openUser: '사용자 상세',
  emptyTitle: '대기 중인 계좌 변경이 없어요',
  emptyDescription: '사용자가 계좌 변경을 신청하면 여기에 표시돼요.',
  drawerApproveTitle: '계좌 변경을 승인할까요?',
  drawerRejectTitle: '계좌 변경을 거절할까요?',
  drawerDescription: '신청 계좌와 현재 계좌를 확인한 뒤 처리해요.',
  approveConfirmTitle: '계좌 변경을 승인할까요?',
  approveConfirmDescription:
    '신청 계좌가 ACTIVE가 되고, 이전 ACTIVE 계좌는 RETIRED로 바뀌어요.',
  rejectConfirmTitle: '계좌 변경을 거절할까요?',
  rejectConfirmDescription: '신청은 REJECTED가 되고, 현재 ACTIVE 계좌는 유지돼요.',
  approveCta: '승인',
  rejectCta: '거절',
  approveSuccess: '계좌 변경을 승인했어요.',
  rejectSuccess: '계좌 변경을 거절했어요.',
  nextApprove: '승인 확인',
  nextReject: '거절 확인',
  labelPending: '변경 신청',
  labelActive: '현재 계좌',
  noActive: '등록된 ACTIVE 계좌 없음',
  noPending: '대기 중인 변경 신청 없음',
}

export function bankAccountStatusLabel(status: UserBankAccountStatus): string {
  switch (status) {
    case 'PENDING_APPROVAL':
      return '승인 대기'
    case 'ACTIVE':
      return '사용 중'
    case 'SUSPENDED':
      return '중지'
    case 'RETIRED':
      return '교체됨'
    case 'CLOSED':
      return '해지'
    case 'REJECTED':
      return '거절'
    default:
      return status
  }
}
