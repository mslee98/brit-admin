import { BentoCell, BentoGrid } from '@/design-system'
import { PartnerBasicInfoWidget } from '@/features/partners/components/overview/PartnerBasicInfoWidget'
import { PartnerContactWidget } from '@/features/partners/components/overview/PartnerContactWidget'
import { PartnerLinkedUsersWidget } from '@/features/partners/components/overview/PartnerLinkedUsersWidget'
import { PartnerMemoWidget } from '@/features/partners/components/overview/PartnerMemoWidget'
import { PartnerQuickLinksWidget } from '@/features/partners/components/overview/PartnerQuickLinksWidget'
import { PartnerWalletWidget } from '@/features/partners/components/overview/PartnerWalletWidget'
import type { Partner, PartnerWallet } from '@/shared/types/partner'

type TabId = 'members' | 'clients' | 'exchanges' | 'fees'

type Props = {
  partner: Partner
  wallet?: PartnerWallet
  walletLoading?: boolean
  onEdit: () => void
  onEditCreditLimit: () => void
  onGoTab: (tab: TabId) => void
}

export function PartnerSummaryTab({
  partner,
  wallet,
  walletLoading,
  onEdit,
  onEditCreditLimit,
  onGoTab,
}: Props) {
  return (
    <BentoGrid className="mt-5">
      <BentoCell span={4}>
        <PartnerBasicInfoWidget partner={partner} onEdit={onEdit} />
      </BentoCell>
      <BentoCell span={4}>
        <PartnerContactWidget partner={partner} onEdit={onEdit} />
      </BentoCell>
      <BentoCell span={4}>
        <PartnerQuickLinksWidget onGoTab={onGoTab} />
      </BentoCell>
      <BentoCell span={4}>
        <PartnerWalletWidget
          wallet={wallet}
          loading={walletLoading}
          onEditLimit={onEditCreditLimit}
        />
      </BentoCell>
      <BentoCell span={8}>
        <PartnerMemoWidget partner={partner} onEdit={onEdit} />
      </BentoCell>
      <BentoCell span={12}>
        <PartnerLinkedUsersWidget partnerId={partner.id} />
      </BentoCell>
    </BentoGrid>
  )
}
