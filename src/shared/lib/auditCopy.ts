/** 감사 로그 actionType 라벨 (brit-api AuditActionType과 같은 목록) */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  // Coin
  ADMIN_COIN_CREDIT: 'Coin 지급',
  ADMIN_COIN_DEBIT: 'Coin 차감',

  // 관리자
  GRANT_ADMIN_ROLE: '관리자로 올리기',
  CHANGE_ADMIN_PROFILE: '등급·리더 바꾸기',
  CHANGE_ADMIN_PERMISSION: '수익·신원 조회 권한',
  ACTIVATE_ADMIN: '관리 업무 다시 켜기',
  DEACTIVATE_ADMIN: '관리 업무 일시 중지',
  REVOKE_ADMIN_ROLE: '관리자 권한 빼기',
  REVOKE_ADMIN_SESSIONS: '로그인 강제 종료',

  // 사용자
  REVOKE_USER_SESSIONS: '사용자 로그인 강제 종료',

  // 은행
  CREATE_BANK: '은행 등록',
  UPDATE_BANK: '은행 정보 수정',
  ACTIVATE_BANK: '은행 사용 켜기',
  DEACTIVATE_BANK: '은행 사용 끄기',

  // 매칭 정책
  CREATE_MATCHING_POLICY: '매칭 정책 등록',

  // 거래·분쟁
  ADMIN_CONFIRM_LATE_PAYMENT: '늦은 입금 확인',
  ADMIN_CONFIRM_NON_PAYMENT: '미입금 확정',
  ADMIN_OPEN_TRADE_DISPUTE: '분쟁 접수',
  ADMIN_RESOLVE_TRADE_DISPUTE: '분쟁 판결',
  ADMIN_ASSIGN_TRADE_DISPUTE: '분쟁 담당자 배정',

  // 업체
  CREATE_PARTNER: '업체 등록',
  UPDATE_PARTNER: '업체 정보 수정',
  SUSPEND_PARTNER: '업체 중지',
  RESUME_PARTNER: '업체 재개',
  TERMINATE_PARTNER: '업체 종료',
  ASSIGN_PARTNER_MEMBER: '업체 담당자 지정',
  REASSIGN_PARTNER_MEMBER: '업체 담당자 바꾸기',
  CHANGE_PARTNER_MEMBER_ROLE: '업체 담당자 역할 바꾸기',
  REMOVE_PARTNER_MEMBER: '업체 담당자 빼기',
  CREATE_PARTNER_CLIENT: '연동 키 발급',
  UPDATE_PARTNER_CLIENT: '연동 키 수정',
  ROTATE_PARTNER_CLIENT_SECRET: '비밀키 재발급',
  REVOKE_PARTNER_CLIENT: '연동 키 폐기',
  CREATE_PARTNER_FEE_POLICY: '수수료 정책 등록',
  DEACTIVATE_PARTNER_FEE_POLICY: '수수료 정책 비활성',
  UPDATE_PARTNER_CREDIT_LIMIT: '마이너스 한도 변경',
  SYNC_PARTNER_EXCHANGE: '업체에 다시 조회',
  SETTLE_PARTNER_EXCHANGE: '업체 결과로 확정',
  NOTE_PARTNER_EXCHANGE_RECON: '업체 결과 확인 메모',
  RETRY_PARTNER_WEBHOOK_DELIVERY: '업체 알림 재전송',

  // 업체 정산
  CHANGE_PARTNER_SETTLEMENT_POLICY: '정산 정책 변경',
  CREATE_PARTNER_SETTLEMENT_STATEMENT: '정산서 만들기',
  VOID_PARTNER_SETTLEMENT_STATEMENT: '정산서 무효',
  RECORD_PARTNER_SETTLEMENT_DEPOSIT: '정산 입금 확인',
  CANCEL_PARTNER_SETTLEMENT_DEPOSIT: '정산 입금 확인 취소',
  RECORD_PARTNER_SETTLEMENT_REFUND: '정산 입금 반환 기록',
  ALLOCATE_PARTNER_SETTLEMENT_DEPOSIT: '정산 입금 배분',
  CANCEL_PARTNER_SETTLEMENT_ALLOCATION: '정산 입금 배분 취소',
  VIEW_PARTNER_SETTLEMENT_EVIDENCE: '정산 입금 증빙 열람',
}

export function auditActionLabel(actionType: string): string {
  return AUDIT_ACTION_LABELS[actionType] ?? '기타 관리 작업'
}
