import { BentoCell, BentoGrid } from '@/design-system'
import { UserAccountsWidget } from '@/features/users/components/overview/UserAccountsWidget'
import { UserActivityWidget } from '@/features/users/components/overview/UserActivityWidget'
import { UserBasicInfoWidget } from '@/features/users/components/overview/UserBasicInfoWidget'
import { UserEligibilityWidget } from '@/features/users/components/overview/UserEligibilityWidget'
import { UserMemoWidget } from '@/features/users/components/overview/UserMemoWidget'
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
  return (
    <BentoGrid>
      <BentoCell span={4}>
        <UserBasicInfoWidget user={user} onGoAudit={onGoAudit} />
      </BentoCell>
      <BentoCell span={4}>
        <UserEligibilityWidget
          user={user}
          bankStatus={bankStatus}
          walletStatus={walletStatus}
          ongoingDisputes={
            provisional ? undefined : opsSnapshot?.ongoingDisputes
          }
          onGoAccountReview={onGoAccountReview}
        />
      </BentoCell>
      <BentoCell span={4}>
        <UserAccountsWidget
          bankStatus={bankStatus}
          opsSnapshot={opsSnapshot}
          onGoAccountReview={onGoAccountReview}
        />
      </BentoCell>
      <BentoCell span={8}>
        <UserActivityWidget
          activities={opsSnapshot?.recentActivities ?? []}
          provisional={provisional}
          onViewAll={onGoAudit}
        />
      </BentoCell>
      <BentoCell span={4}>
        <UserMemoWidget />
      </BentoCell>
    </BentoGrid>
  )
}
