import {
  ActionMenu,
  Button,
  PageHeader,
  RelativeTime,
  UserStatusBadge,
} from '@/design-system'
import { shortUserId } from '@/features/users/lib/opsFormat'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminUserDetail } from '@/shared/types/user'
import { Link } from 'react-router-dom'

type Props = {
  user: AdminUserDetail
  onSuspend: () => void
  onUnsuspend: () => void
  onOpenSessions: () => void
  onOpenWithdraw: () => void
  onGoAccountReview: () => void
  onOpenCreditCoin: () => void
  onOpenCoinPurchase: () => void
}

export function UserDetailHeader({
  user,
  onSuspend,
  onUnsuspend,
  onOpenSessions,
  onOpenWithdraw,
  onGoAccountReview,
  onOpenCreditCoin,
  onOpenCoinPurchase,
}: Props) {
  const metaId = `USER-${shortUserId(user.id)}`
  const lastLogin = user.lastLoginAt ? (
    <>
      최근 로그인 <RelativeTime iso={user.lastLoginAt} /> 전
    </>
  ) : (
    <>최근 로그인 없음</>
  )

  const dangerItems = [
    ...(user.status === 'ACTIVE'
      ? [
          {
            id: 'suspend',
            label: '이용 정지',
            onSelect: onSuspend,
            tone: 'danger' as const,
          },
        ]
      : []),
    ...(user.status !== 'WITHDRAWN' && user.status !== 'PENDING'
      ? [
          {
            id: 'withdraw',
            label: '강제 탈퇴',
            onSelect: onOpenWithdraw,
            tone: 'danger' as const,
          },
        ]
      : []),
  ]

  return (
    <PageHeader
      title={
        <span className="inline-flex flex-wrap items-center gap-2">
          <span>{user.name}</span>
          <UserStatusBadge status={user.status} />
        </span>
      }
      description={
        <>
          <span>
            {user.loginId}
            {user.nickname ? ` · @${user.nickname}` : ''} · {metaId}
          </span>
          <span className="mt-1 block text-text-tertiary">
            가입 {formatDateTime(user.registrationSubmittedAt)} · {lastLogin}
          </span>
        </>
      }
      actions={
        <div className="flex items-center gap-2">
          {user.status === 'SUSPENDED' ? (
            <Button size="sm" onClick={onUnsuspend}>
              이용 재개
            </Button>
          ) : null}
          {user.status === 'PENDING' ? (
            <Link
              to={`/users/approvals?review=${user.id}`}
              className="inline-flex h-9 items-center justify-center rounded-ds-sm bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-hover"
            >
              {user.registrationBankRejection
                ? '반려 내용 보기'
                : '가입 승인에서 심사'}
            </Link>
          ) : null}
          <ActionMenu
            items={[
              {
                id: 'sessions',
                label: '로그인 기기 전부 종료',
                onSelect: onOpenSessions,
              },
              {
                id: 'account',
                label: '계좌 관리',
                onSelect: onGoAccountReview,
              },
              {
                id: 'coin-purchase',
                label: '충전 요청',
                onSelect: onOpenCoinPurchase,
                disabled: user.status !== 'ACTIVE',
              },
              {
                id: 'coin-adjust',
                label: 'Coin 보정',
                onSelect: onOpenCreditCoin,
              },
              {
                id: 'reset-password',
                label: '비밀번호 초기화 (예정)',
                onSelect: () => undefined,
                disabled: true,
              },
              ...dangerItems,
            ]}
          >
            <Button variant="secondary" size="sm">
              관리 작업 ▾
            </Button>
          </ActionMenu>
        </div>
      }
    />
  )
}
