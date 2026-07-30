import type { Customer } from '@/shared/types/user'
import type { Conversation, Message } from '@/shared/types/chat'
import type { Macro, RolePermission, Tag } from '@/shared/types/ops'

export const MOCK_SESSION = {
  id: 'agent-1',
  name: '김상담',
  role: 'CS_OPERATOR' as const,
}

/** Static CS KPIs (matching / dispute). Inbox intake is derived live in metricsApi. */
export const mockCsKpis = {
  matchingCount: 128,
  disputeCount: 7,
}

export const mockTags: Tag[] = [
  { id: 'tag-1', name: '결제문의', color: 'brand' },
  { id: 'tag-2', name: '계정', color: 'warning' },
  { id: 'tag-3', name: '긴급', color: 'danger' },
  { id: 'tag-4', name: '온보딩', color: 'success' },
]

export const mockCustomers: Customer[] = [
  {
    id: 'cust-1',
    loginId: 'minsu_park',
    phoneE164: '+821012345678',
    status: 'ACTIVE',
    lastLoginAt: '2026-07-27T09:12:00+09:00',
    name: '박민수',
    nickname: '민수',
    roles: ['CONSUMER'],
    tagIds: ['tag-1'],
    memo: '결제 영수증 재발급 요청 이력 있음',
    createdAt: '2025-11-02T10:00:00+09:00',
  },
  {
    id: 'cust-2',
    loginId: 'jieun_kim',
    phoneE164: '+821098765432',
    status: 'ACTIVE',
    lastLoginAt: '2026-07-28T08:01:00+09:00',
    name: '김지은',
    nickname: '지은이',
    roles: ['CONSUMER'],
    tagIds: ['tag-2', 'tag-3'],
    memo: '',
    createdAt: '2026-01-15T14:20:00+09:00',
  },
  {
    id: 'cust-3',
    loginId: 'partner_lee',
    phoneE164: '+821055501234',
    status: 'ACTIVE',
    lastLoginAt: '2026-07-26T18:40:00+09:00',
    name: '이파트너',
    nickname: '파트너리',
    roles: ['PARTNER_MEMBER', 'PARTNER_ADMIN'],
    tagIds: ['tag-4'],
    memo: '파트너 온보딩 진행 중',
    createdAt: '2026-03-01T09:00:00+09:00',
  },
  {
    id: 'cust-4',
    loginId: 'pending_user',
    phoneE164: '+821033344455',
    status: 'PENDING',
    lastLoginAt: null,
    name: '최대기',
    nickname: '대기중',
    roles: ['CONSUMER'],
    tagIds: [],
    memo: '본인인증 미완료',
    createdAt: '2026-07-25T11:00:00+09:00',
  },
  {
    id: 'cust-5',
    loginId: 'suspended_oh',
    phoneE164: '+821077788899',
    status: 'SUSPENDED',
    lastLoginAt: '2026-06-01T12:00:00+09:00',
    name: '오정지',
    nickname: '정지됨',
    roles: ['CONSUMER'],
    tagIds: ['tag-3'],
    memo: '부정 이용 의심으로 일시 정지',
    createdAt: '2025-08-20T16:30:00+09:00',
  },
]

export const mockConversations: Conversation[] = [
  {
    id: 'conv-1',
    customerId: 'cust-1',
    subject: '결제 내역 확인 요청',
    status: 'open',
    assigneeId: 'agent-1',
    unreadCount: 2,
    tagIds: ['tag-1'],
    lastMessageAt: '2026-07-28T10:42:00+09:00',
    lastMessagePreview: '어제 결제분이 두 번 잡혀서요.',
  },
  {
    id: 'conv-2',
    customerId: 'cust-2',
    subject: '로그인 비밀번호 재설정',
    status: 'pending',
    assigneeId: 'agent-1',
    unreadCount: 0,
    tagIds: ['tag-2', 'tag-3'],
    lastMessageAt: '2026-07-28T09:15:00+09:00',
    lastMessagePreview: '메일 확인 후 다시 연락드릴게요.',
  },
  {
    id: 'conv-3',
    customerId: 'cust-3',
    subject: '파트너 정산 일정 문의',
    status: 'open',
    assigneeId: null,
    unreadCount: 1,
    tagIds: ['tag-4'],
    lastMessageAt: '2026-07-28T08:50:00+09:00',
    lastMessagePreview: '이번 달 정산일이 언제인가요?',
  },
  {
    id: 'conv-4',
    customerId: 'cust-5',
    subject: '계정 정지 해제 요청',
    status: 'done',
    assigneeId: 'agent-1',
    unreadCount: 0,
    tagIds: ['tag-3'],
    lastMessageAt: '2026-07-20T15:00:00+09:00',
    lastMessagePreview: '안내드린 서류 접수 완료했습니다.',
  },
  {
    id: 'conv-5',
    customerId: 'cust-1',
    subject: '영수증 재발급',
    status: 'done',
    assigneeId: 'agent-1',
    unreadCount: 0,
    tagIds: ['tag-1'],
    lastMessageAt: '2026-07-10T11:20:00+09:00',
    lastMessagePreview: '이메일로 영수증 보내드렸습니다.',
  },
]

export const mockMessages: Message[] = [
  {
    id: 'msg-1',
    conversationId: 'conv-1',
    sender: 'customer',
    body: '안녕하세요. 어제 결제분이 두 번 잡혀서요.',
    createdAt: '2026-07-28T10:40:00+09:00',
  },
  {
    id: 'msg-2',
    conversationId: 'conv-1',
    sender: 'customer',
    body: '확인 부탁드립니다.',
    createdAt: '2026-07-28T10:42:00+09:00',
  },
  {
    id: 'msg-3',
    conversationId: 'conv-2',
    sender: 'customer',
    body: '비밀번호를 잊어버렸습니다. 재설정이 안 돼요.',
    createdAt: '2026-07-28T09:00:00+09:00',
  },
  {
    id: 'msg-4',
    conversationId: 'conv-2',
    sender: 'agent',
    body: '메일 확인 후 다시 연락드릴게요.',
    createdAt: '2026-07-28T09:15:00+09:00',
  },
  {
    id: 'msg-5',
    conversationId: 'conv-3',
    sender: 'customer',
    body: '이번 달 정산일이 언제인가요?',
    createdAt: '2026-07-28T08:50:00+09:00',
  },
  {
    id: 'msg-6',
    conversationId: 'conv-4',
    sender: 'customer',
    body: '계정 정지 해제 부탁드립니다.',
    createdAt: '2026-07-20T14:00:00+09:00',
  },
  {
    id: 'msg-7',
    conversationId: 'conv-4',
    sender: 'agent',
    body: '안내드린 서류 접수 완료했습니다. 검토 후 안내드릴게요.',
    createdAt: '2026-07-20T15:00:00+09:00',
  },
  {
    id: 'msg-8',
    conversationId: 'conv-5',
    sender: 'customer',
    body: '지난달 영수증 재발급 가능할까요?',
    createdAt: '2026-07-10T10:00:00+09:00',
  },
  {
    id: 'msg-9',
    conversationId: 'conv-5',
    sender: 'agent',
    body: '이메일로 영수증 보내드렸습니다.',
    createdAt: '2026-07-10T11:20:00+09:00',
  },
]

export const mockMacros: Macro[] = [
  {
    id: 'macro-1',
    title: '인사',
    body: '안녕하세요, Brit 고객센터입니다. 무엇을 도와드릴까요?',
    updatedAt: '2026-07-01T10:00:00+09:00',
  },
  {
    id: 'macro-2',
    title: '결제 확인 중',
    body: '결제 내역을 확인 중입니다. 잠시만 기다려 주세요.',
    updatedAt: '2026-07-05T10:00:00+09:00',
  },
  {
    id: 'macro-3',
    title: '추가 정보 요청',
    body: '정확한 확인을 위해 주문번호와 결제 일시를 알려주세요.',
    updatedAt: '2026-07-10T10:00:00+09:00',
  },
]

export const mockRolePermissions: RolePermission[] = [
  {
    role: 'CS_OPERATOR',
    permissions: {
      'inbox.read': true,
      'inbox.reply': true,
      'customers.read': true,
      'customers.edit': false,
      'ops.macros': true,
      'ops.tags': true,
      'ops.roles': false,
    },
  },
  {
    role: 'DISPUTE_OPERATOR',
    permissions: {
      'inbox.read': true,
      'inbox.reply': true,
      'customers.read': true,
      'customers.edit': true,
      'ops.macros': false,
      'ops.tags': true,
      'ops.roles': false,
    },
  },
  {
    role: 'PARTNER_ADMIN',
    permissions: {
      'inbox.read': true,
      'inbox.reply': false,
      'customers.read': true,
      'customers.edit': false,
      'ops.macros': false,
      'ops.tags': false,
      'ops.roles': false,
    },
  },
  {
    role: 'PLATFORM_ADMIN',
    permissions: {
      'inbox.read': true,
      'inbox.reply': true,
      'customers.read': true,
      'customers.edit': true,
      'ops.macros': true,
      'ops.tags': true,
      'ops.roles': true,
    },
  },
]
