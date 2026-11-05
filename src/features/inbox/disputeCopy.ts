import type {
  DisputePriority,
  DisputeResolution,
  DisputeStatus,
} from '@/shared/types/disputes'

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger'

export const disputeReasonOptions = [
  { value: '', label: '전체 사유' },
  { value: 'NOT_RECEIVED', label: '입금 미수신' },
  { value: 'SELLER_NO_CONFIRM', label: '판매자 미확인' },
  { value: 'SELLER_CONFIRMATION_TIMEOUT', label: '판매자 확인 시간 초과' },
  { value: 'FALSE_REPORT', label: '허위 입금 신고' },
  { value: 'WRONG_AMOUNT', label: '입금 금액이 달라요' },
  { value: 'WRONG_ACCOUNT', label: '계좌가 달라요' },
  { value: 'ADMIN_OPENED', label: '관리자 접수' },
] as const

export function isOpenDisputeStatus(
  status: DisputeStatus | null | undefined,
): boolean {
  return status != null && status !== 'RESOLVED' && status !== 'CANCELLED'
}

export function disputeResolutionLabel(
  resolution: DisputeResolution | null | undefined,
): string {
  switch (resolution) {
    case 'FORCE_COMPLETE':
      return '강제 완료'
    case 'FORCE_CANCEL':
      return '강제 취소'
    case 'RESUME':
      return '입금 대기로 재개'
    default:
      return '종료'
  }
}

export function disputeStatusLabel(status: DisputeStatus): string {
  switch (status) {
    case 'OPEN_UNASSIGNED':
      return '미배정'
    case 'ASSIGNED':
      return '배정됨'
    case 'IN_REVIEW':
      return '검토 중'
    case 'EVIDENCE_REQUIRED':
      return '증빙 요청'
    case 'RESOLVED':
      return '종료'
    case 'CANCELLED':
      return '취소'
  }
}

export function disputeStatusTone(status: DisputeStatus): Tone {
  switch (status) {
    case 'OPEN_UNASSIGNED':
      return 'warning'
    case 'ASSIGNED':
    case 'IN_REVIEW':
      return 'brand'
    case 'EVIDENCE_REQUIRED':
      return 'danger'
    case 'RESOLVED':
      return 'success'
    case 'CANCELLED':
      return 'neutral'
  }
}

export function disputeReasonLabel(code: string): string {
  const found = disputeReasonOptions.find((item) => item.value === code)
  return found?.label || code
}

export function disputePriorityLabel(priority: DisputePriority): string {
  switch (priority) {
    case 'LOW':
      return '낮음'
    case 'NORMAL':
      return '보통'
    case 'HIGH':
      return '높음'
  }
}

/** CS next-step hint under summary bar */
export function disputeNextStepHint(status: DisputeStatus): string {
  switch (status) {
    case 'OPEN_UNASSIGNED':
      return '담당자를 배정하세요.'
    case 'ASSIGNED':
      return '당사자와 대화로 입금 여부를 확인하세요.'
    case 'IN_REVIEW':
      return '대화로 입금 여부를 확인한 뒤 해결을 결정하세요.'
    case 'EVIDENCE_REQUIRED':
      return '증빙을 요청하거나 제출된 증빙을 확인하세요.'
    case 'RESOLVED':
    case 'CANCELLED':
      return '종료된 분쟁이에요. 대화는 읽기만 할 수 있어요.'
  }
}

/** Queue card one-liner under reason */
export function disputeQueueSubtitle(reasonCode: string): string {
  switch (reasonCode) {
    case 'NOT_RECEIVED':
      return '구매자 입금 선언 · 판매자 미확인'
    case 'SELLER_NO_CONFIRM':
      return '판매자 확인 지연'
    case 'SELLER_CONFIRMATION_TIMEOUT':
      return '판매자 확인 시간 초과'
    case 'FALSE_REPORT':
      return '허위 입금 신고 의심'
    case 'WRONG_AMOUNT':
      return '입금 금액 불일치'
    case 'WRONG_ACCOUNT':
      return '계좌 불일치'
    case 'ADMIN_OPENED':
      return '관리자 수동 접수'
    default:
      return disputeReasonLabel(reasonCode)
  }
}
