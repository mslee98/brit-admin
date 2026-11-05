import { Badge } from './Badge'
import type { ConversationStatus } from '@/shared/types/chat'
import type { UserBankAccountStatus, UserStatus, WalletStatus } from '@/shared/types/user'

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

const bankTone: Record<
  UserBankAccountStatus,
  'neutral' | 'brand' | 'success' | 'warning' | 'danger'
> = {
  PENDING_APPROVAL: 'warning',
  ACTIVE: 'success',
  SUSPENDED: 'danger',
  RETIRED: 'neutral',
  CLOSED: 'neutral',
  REJECTED: 'danger',
}

const bankLabel: Record<UserBankAccountStatus, string> = {
  PENDING_APPROVAL: '승인대기',
  ACTIVE: '활성',
  SUSPENDED: '정지',
  RETIRED: '은퇴',
  CLOSED: '해지',
  REJECTED: '반려',
}

const walletTone: Record<
  WalletStatus,
  'neutral' | 'brand' | 'success' | 'warning' | 'danger'
> = {
  NORMAL: 'success',
  LOCKED: 'danger',
  RESTRICTED: 'warning',
}

const walletLabel: Record<WalletStatus, string> = {
  NORMAL: '정상',
  LOCKED: '잠금',
  RESTRICTED: '제한',
}

export function labelUserStatus(status: UserStatus): string {
  return userStatusLabel[status] ?? status
}

export function labelBankAccountStatus(
  status: UserBankAccountStatus,
): string {
  return bankLabel[status] ?? status
}

export function labelWalletStatus(status: WalletStatus): string {
  return walletLabel[status] ?? status
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <Badge tone={userStatusTone[status]}>{labelUserStatus(status)}</Badge>
}

export function ConversationStatusBadge({
  status,
}: {
  status: ConversationStatus
}) {
  return <Badge tone={convTone[status]}>{convLabel[status]}</Badge>
}

export function BankAccountStatusBadge({
  status,
}: {
  status: UserBankAccountStatus
}) {
  return <Badge tone={bankTone[status]}>{bankLabel[status]}</Badge>
}

export function WalletStatusBadge({ status }: { status: WalletStatus }) {
  return <Badge tone={walletTone[status]}>{walletLabel[status]}</Badge>
}

export function StatusBadge({
  kind,
  value,
}: {
  kind: 'user' | 'conversation' | 'bankAccount' | 'wallet'
  value: UserStatus | ConversationStatus | UserBankAccountStatus | WalletStatus
}) {
  if (kind === 'user') {
    return <UserStatusBadge status={value as UserStatus} />
  }
  if (kind === 'bankAccount') {
    return <BankAccountStatusBadge status={value as UserBankAccountStatus} />
  }
  if (kind === 'wallet') {
    return <WalletStatusBadge status={value as WalletStatus} />
  }
  return <ConversationStatusBadge status={value as ConversationStatus} />
}
