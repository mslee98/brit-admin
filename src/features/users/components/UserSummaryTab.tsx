import {
  Badge,
  BankAccountStatusBadge,
  DefinitionList,
  Section,
  WalletStatusBadge,
} from '@/design-system'
import { UserRecentActivity } from '@/features/users/components/UserRecentActivity'
import { approvalResultLabel } from '@/features/users/lib/userDisplay'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type {
  AdminUserDetail,
  UserBankAccountStatus,
  UserOpsSnapshot,
  WalletStatus,
} from '@/shared/types/user'

type Props = {
  user: AdminUserDetail
  bankStatus: UserBankAccountStatus
  walletStatus: WalletStatus
  opsSnapshot?: UserOpsSnapshot
  provisional?: boolean
  onGoAccountReview: () => void
  onGoAudit: () => void
}

export function UserSummaryTab({
  user,
  bankStatus,
  walletStatus,
  opsSnapshot,
  provisional,
  onGoAccountReview,
  onGoAudit,
}: Props) {
  const roles = user.roles ?? []
  const bankLine = [opsSnapshot?.bankName, opsSnapshot?.accountNumberMasked]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <Section title="사용자 정보">
          <DefinitionList
            items={[
              { label: '휴대전화', value: maskPhone(user.phoneE164) },
              { label: '생년월일', value: user.birthDate },
              { label: '통신사', value: user.mobileCarrier },
              {
                label: '가입 승인',
                value: user.approvedAt
                  ? formatDateTime(user.approvedAt)
                  : approvalResultLabel(user),
              },
            ]}
          />
          {roles.length ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {roles.map((r) => (
                <Badge key={r}>{r}</Badge>
              ))}
            </div>
          ) : null}
        </Section>

        <Section
          title="계좌 및 인증"
          actions={
            <button
              type="button"
              onClick={onGoAccountReview}
              className="text-sm font-medium text-brand hover:underline"
            >
              계좌·심사 보기
            </button>
          }
        >
          <DefinitionList
            items={[
              {
                label: '계좌',
                value: bankLine || '—',
              },
              {
                label: '계좌 상태',
                value: <BankAccountStatusBadge status={bankStatus} />,
              },
              {
                label: '예금주',
                value: user.name,
              },
              {
                label: '외부 실명 확인',
                value:
                  user.status === 'ACTIVE' || user.status === 'SUSPENDED'
                    ? '완료'
                    : '확인 필요',
              },
              {
                label: '지갑',
                value: <WalletStatusBadge status={walletStatus} />,
              },
            ]}
          />
        </Section>
      </div>

      <UserRecentActivity
        activities={opsSnapshot?.recentActivities ?? []}
        provisional={provisional}
        onViewAll={onGoAudit}
      />
    </div>
  )
}
