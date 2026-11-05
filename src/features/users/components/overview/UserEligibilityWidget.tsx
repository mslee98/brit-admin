import {
  Badge,
  BankAccountStatusBadge,
  DefinitionList,
  UserStatusBadge,
  WalletStatusBadge,
  WidgetCard,
} from '@/design-system'
import { deriveTradeEligibility } from '@/features/users/lib/userDisplay'
import type {
  AdminUserDetail,
  UserBankAccountStatus,
  WalletStatus,
} from '@/shared/types/user'

type Props = {
  user: AdminUserDetail
  bankStatus: UserBankAccountStatus
  walletStatus: WalletStatus
  ongoingDisputes?: number
  onGoAccountReview: () => void
}

export function UserEligibilityWidget({
  user,
  bankStatus,
  walletStatus,
  ongoingDisputes,
  onGoAccountReview,
}: Props) {
  const eligibility = deriveTradeEligibility({
    status: user.status,
    bankStatus,
    walletStatus,
    ongoingDisputes,
  })

  return (
    <WidgetCard
      title="계정·거래 자격"
      action={
        <button
          type="button"
          onClick={onGoAccountReview}
          className="text-sm font-medium text-brand hover:underline"
        >
          계좌·심사
        </button>
      }
    >
      <DefinitionList
        dense
        items={[
          {
            label: '회원 상태',
            value: <UserStatusBadge status={user.status} />,
          },
          {
            label: '계좌 상태',
            value: <BankAccountStatusBadge status={bankStatus} />,
          },
          {
            label: '지갑 상태',
            value: <WalletStatusBadge status={walletStatus} />,
          },
          {
            label: '거래 자격',
            value: (
              <span className="inline-flex flex-wrap items-center gap-2">
                <Badge tone={eligibility.tone}>{eligibility.label}</Badge>
                {eligibility.reasons.length > 0 ? (
                  <span className="text-sm text-text-secondary">
                    {eligibility.reasons.join(' · ')}
                  </span>
                ) : null}
              </span>
            ),
          },
        ]}
      />
    </WidgetCard>
  )
}
