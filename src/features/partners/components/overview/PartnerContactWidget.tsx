import { DefinitionList, WidgetCard } from '@/design-system'
import type { Partner } from '@/shared/types/partner'

type Props = {
  partner: Partner
  onEdit: () => void
}

export function PartnerContactWidget({ partner, onEdit }: Props) {
  return (
    <WidgetCard
      title="담당 연락처"
      action={
        <button
          type="button"
          onClick={onEdit}
          className="text-sm font-medium text-brand hover:underline"
        >
          수정
        </button>
      }
    >
      <DefinitionList
        dense
        items={[
          { label: '이름', value: partner.contactName },
          { label: '연락처', value: partner.contactPhone },
          { label: '이메일', value: partner.contactEmail },
          {
            label: '텔레그램',
            value: partner.contactTelegram || '—',
          },
        ]}
      />
    </WidgetCard>
  )
}
