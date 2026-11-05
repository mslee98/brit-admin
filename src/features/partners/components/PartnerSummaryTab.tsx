import { BentoCell, BentoGrid } from '@/design-system'
import { PartnerBasicInfoWidget } from '@/features/partners/components/overview/PartnerBasicInfoWidget'
import { PartnerContactWidget } from '@/features/partners/components/overview/PartnerContactWidget'
import { PartnerMemoWidget } from '@/features/partners/components/overview/PartnerMemoWidget'
import { PartnerQuickLinksWidget } from '@/features/partners/components/overview/PartnerQuickLinksWidget'
import type { Partner } from '@/shared/types/partner'

type TabId = 'members' | 'clients' | 'fees'

type Props = {
  partner: Partner
  onEdit: () => void
  onGoTab: (tab: TabId) => void
}

export function PartnerSummaryTab({ partner, onEdit, onGoTab }: Props) {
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
      <BentoCell span={12}>
        <PartnerMemoWidget partner={partner} onEdit={onEdit} />
      </BentoCell>
    </BentoGrid>
  )
}
