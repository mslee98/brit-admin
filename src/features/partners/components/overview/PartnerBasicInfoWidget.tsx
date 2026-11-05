import { Badge, DefinitionList, FieldHint, WidgetCard } from '@/design-system'
import {
  partnerLabels,
  partnerStatusLabel,
  partnerStatusTone,
} from '@/features/partners/lib/partnersCopy'
import { formatDateTime } from '@/shared/lib/utils'
import type { Partner } from '@/shared/types/partner'

type Props = {
  partner: Partner
  onEdit: () => void
}

export function PartnerBasicInfoWidget({ partner, onEdit }: Props) {
  return (
    <WidgetCard
      title="기본 정보"
      action={
        <button
          type="button"
          onClick={onEdit}
          className="text-sm font-medium text-brand hover:underline"
        >
          정보 수정
        </button>
      }
    >
      <DefinitionList
        dense
        items={[
          { label: '업체 코드', value: partner.code },
          { label: '업체명', value: partner.name },
          {
            label: '상태',
            value: (
              <Badge tone={partnerStatusTone[partner.status]}>
                {partnerStatusLabel(partner.status)}
              </Badge>
            ),
          },
          {
            label: '등록',
            value: formatDateTime(partner.createdAt),
          },
          {
            label: '수정',
            value: formatDateTime(partner.updatedAt),
          },
        ]}
      />
      <FieldHint className="mt-3">{partnerLabels.codeImmutableHint}</FieldHint>
    </WidgetCard>
  )
}
