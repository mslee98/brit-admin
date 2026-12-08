import type {
  SupportConversationStatus,
  SupportEscalatedTo,
  SupportOpsStatus,
} from '@/shared/types/support'

const TOPIC_LABEL: Record<string, string> = {
  'account.login': '로그인·아이디·비밀번호',
  'account.pin': '거래 PIN',
  'account.bank': '계좌·가입 심사',
  'trade.progress': '진행 거래·입금',
  'trade.history': '거래내역·잔액',
  'market.partner': '거래소·업체',
  'app.notify': '알림·앱',
}

export function supportTopicLabel(topic: string | null | undefined): string {
  if (!topic) return '일반 상담'
  return TOPIC_LABEL[topic] ?? topic
}

export function supportStatusLabel(status: SupportConversationStatus): string {
  switch (status) {
    case 'OPEN':
      return '미배정'
    case 'ASSIGNED':
      return '담당 배정'
    case 'WAITING_USER':
      return '고객 대기'
    case 'WAITING_OPS':
      return '내부 확인'
    case 'ESCALATED':
      return '이관됨'
    case 'CLOSED':
      return '종료'
    default:
      return status
  }
}

export function supportOpsStatusLabel(status: SupportOpsStatus): string {
  switch (status) {
    case 'QUEUED':
      return '대기'
    case 'IN_PROGRESS':
      return '진행'
    case 'WAITING_EXTERNAL':
      return '외부 대기'
    case 'ON_HOLD':
      return '보류'
    case 'DONE':
      return '완료'
    default:
      return status
  }
}

export function supportEscalatedLabel(target: SupportEscalatedTo): string {
  switch (target) {
    case 'DISPUTE':
      return '분쟁'
    case 'REVIEW':
      return '심사'
    case 'INVESTIGATION':
      return '조사'
    case 'RECOVERY':
      return '결과 확인·복구'
    default:
      return target
  }
}

export function isOpenSupportStatus(status: SupportConversationStatus): boolean {
  return status !== 'CLOSED'
}
