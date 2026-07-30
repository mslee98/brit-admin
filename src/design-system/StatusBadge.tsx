import { Badge } from './Badge'
import type { ConversationStatus } from '@/shared/types/chat'
import type { UserStatus } from '@/shared/types/user'

const userStatusTone: Record<
  UserStatus,
  'neutral' | 'brand' | 'success' | 'warning' | 'danger'
> = {
  PENDING: 'warning',
  ACTIVE: 'success',
  SUSPENDED: 'danger',
  WITHDRAWN: 'neutral',
  REJECTED: 'danger',
}

const userStatusLabel: Record<UserStatus, string> = {
  PENDING: '승인대기',
  ACTIVE: '활성',
  SUSPENDED: '정지',
  WITHDRAWN: '탈퇴',
  REJECTED: '반려',
}

const convTone: Record<
  ConversationStatus,
  'neutral' | 'brand' | 'success' | 'warning' | 'danger'
> = {
  open: 'brand',
  pending: 'warning',
  done: 'neutral',
}

const convLabel: Record<ConversationStatus, string> = {
  open: '진행',
  pending: '대기',
  done: '완료',
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <Badge tone={userStatusTone[status]}>{userStatusLabel[status]}</Badge>
}

export function ConversationStatusBadge({
  status,
}: {
  status: ConversationStatus
}) {
  return <Badge tone={convTone[status]}>{convLabel[status]}</Badge>
}

export function StatusBadge({
  kind,
  value,
}: {
  kind: 'user' | 'conversation'
  value: UserStatus | ConversationStatus
}) {
  if (kind === 'user') {
    return <UserStatusBadge status={value as UserStatus} />
  }
  return <ConversationStatusBadge status={value as ConversationStatus} />
}
