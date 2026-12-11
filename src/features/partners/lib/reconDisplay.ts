import type { CompareResult } from '@/design-system'

/**
 * 업체 결과 확인(구 "대사") 화면 공용 표시 규칙.
 * 원문 enum(brit-api PartnerExternalResultStatus 등)을 화면에 그대로 쓰지 않는다.
 */

/** 업체 쪽 처리 결과 */
export function externalResultLabel(status: string): string {
  switch (status) {
    case 'SUCCEEDED':
      return '업체 처리 성공'
    case 'FAILED':
      return '업체 처리 실패'
    case 'NOT_FOUND':
      return '업체에 기록 없음'
    case 'UNKNOWN':
      return '업체 결과 모름'
    default:
      return '확인 필요'
  }
}

/** Brit은 아직 확정 전인데 업체 결과가 확정이면 어긋난 것이다. */
export function externalCompare(status: string): CompareResult {
  if (status === 'SUCCEEDED' || status === 'FAILED') return 'mismatch'
  return 'unknown'
}

/** Brit 쪽 처리가 이미 확정(완료·실패 확정)됐는지 (PartnerExchangeStatus) */
export function isReconSettled(status: string | null | undefined): boolean {
  return status === 'COMPLETED' || status === 'FAILED_CONFIRMED'
}

/** 업체 결과로 바로 확정할 수 있는지 (서버 `canSettle`과 같은 기준) */
export function isTerminalExternal(status: string): boolean {
  return status === 'SUCCEEDED' || status === 'FAILED'
}

export function reconGuidance(external: string): string[] {
  switch (external) {
    case 'SUCCEEDED':
      return [
        '업체는 처리를 끝냈는데 Brit은 아직 확정하지 않았어요.',
        '업체 결과로 확정하면 잠긴 Coin이 소진되고 전환이 완료돼요.',
      ]
    case 'FAILED':
      return [
        '업체가 실패로 응답했어요. 잠긴 Coin이 남아 있는지 확인해요.',
        '업체 결과로 확정하면 잠긴 Coin이 사용자에게 돌아가요.',
      ]
    default:
      return [
        '업체 결과를 아직 몰라요. 확정하기 전에 업체에 다시 조회해요.',
        '조회해도 모르면 업체 담당자에게 확인하고 메모를 남겨요.',
      ]
  }
}

/** 자동 처리 작업 상태 (PartnerExchangeJobStatus) */
export function reconJobStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'PENDING':
      return '대기'
    case 'CLAIMED':
      return '처리 중'
    case 'COMPLETED':
      return '완료'
    case 'FAILED':
      return '실패'
    case 'MANUAL_REVIEW':
      return '수동 확인'
    case 'PAUSED':
      return '일시 중지'
    case null:
    case undefined:
      return '—'
    default:
      return '확인 필요'
  }
}

/** 자동 처리 작업의 마지막 오류 (partner_exchange_jobs.last_error_code — 워커가 쓰는 값만) */
export function reconJobErrorLabel(code: string | null | undefined): string {
  switch (code) {
    case 'RECONCILIATION_REQUIRED':
      return '업체 결과와 Brit 기록이 맞지 않아 확인 필요'
    case 'EXTERNAL_UNKNOWN':
      return '업체 결과를 알 수 없음'
    case 'EXTERNAL_NOT_FOUND':
      return '업체에 거래 기록 없음'
    case 'PARTNER_PROCESSING':
      return '업체 처리 중'
    case 'CREDIT_PENDING':
      return '업체 호출 전'
    case 'OUTBOUND_MUTATION_PAUSED':
      return '업체 호출 긴급 중단으로 보류'
    case 'WORKER_EXCEPTION':
      return '자동 처리 중 예외 발생'
    case 'JOB_TYPE_MISMATCH':
      return '작업 종류가 전환 상태와 맞지 않음'
    case 'EXCHANGE_NOT_FOUND':
      return '전환 기록을 찾지 못함'
    case null:
    case undefined:
      return '—'
    default:
      return '기타 오류'
  }
}

/** 업체 호출 1회 결과 (PartnerExchangeAttemptResult) */
export function reconAttemptResultLabel(result: string): string {
  switch (result) {
    case 'REQUESTED':
      return '요청함'
    case 'SUCCEEDED':
      return '성공'
    case 'FAILED':
      return '실패'
    case 'PROCESSING':
      return '업체 처리 중'
    case 'UNKNOWN':
      return '결과 모름'
    case 'TRANSPORT_ERROR':
      return '통신 오류'
    default:
      return '확인 필요'
  }
}

/** 업체 호출 종류 (PartnerExchangeAttemptType) */
export function reconAttemptTypeLabel(type: string): string {
  switch (type) {
    case 'CREDIT':
      return '지급 요청'
    case 'DEBIT':
      return '차감 요청'
    case 'STATUS':
      return '결과 조회'
    default:
      return '확인 필요'
  }
}

/** 운영 메모 종류 (PartnerExchangeOpsNoteAction) */
export function reconNoteActionLabel(action: string): string {
  switch (action) {
    case 'NOTE':
      return '메모'
    case 'SYNC':
      return '다시 조회'
    case 'SETTLE':
      return '확정'
    case 'RETRY_WEBHOOK':
      return '알림 재전송'
    case 'ESCALATE':
      return '에스컬레이션'
    default:
      return '기록'
  }
}

/** 업체로 보내는 결과 알림(Webhook) 전송 상태 (PartnerWebhookDeliveryStatus) */
export function reconDeliveryStatusLabel(status: string): string {
  switch (status) {
    case 'PENDING':
      return '전송 대기'
    case 'CLAIMED':
      return '전송 중'
    case 'DELIVERED':
      return '전송됨'
    case 'FAILED':
      return '전송 실패'
    case 'SKIPPED':
      return '건너뜀'
    default:
      return '확인 필요'
  }
}

/** 전환(충전·환전) 요청 상태 (PartnerPaymentIntentStatus) */
export function reconIntentStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'CREATED':
      return '생성됨'
    case 'USER_AUTHORIZED':
      return '사용자 승인'
    case 'PAYMENT_PROCESSING':
      return '처리 중'
    case 'COMPLETED':
      return '완료'
    case 'FAILED':
      return '실패'
    case 'CANCELLED':
      return '취소'
    case 'EXPIRED':
      return '만료'
    case null:
    case undefined:
      return '—'
    default:
      return '확인 필요'
  }
}
