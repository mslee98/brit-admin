import { Badge, DefinitionList, WidgetCard } from '@/design-system'
import { approvalResultLabel } from '@/features/users/lib/userDisplay'
import { formatDateTime, formatPhone, formatResidentNumber } from '@/shared/lib/utils'
import type { AdminUserDetail } from '@/shared/types/user'

type Props = {
  user: AdminUserDetail
  onGoAudit: () => void
}

export function UserBasicInfoWidget({ user, onGoAudit }: Props) {
  const roles = user.roles ?? []

  return (
    <WidgetCard
      title="기본 정보"
      action={
        <button
          type="button"
          onClick={onGoAudit}
          className="text-sm font-medium text-brand hover:underline"
        >
          수정 이력
        </button>
      }
    >
      <DefinitionList
        dense
        items={[
          { label: '휴대전화', value: formatPhone(user.phoneE164) },
          { label: '생년월일', value: user.birthDate },
          { label: '주민번호', value: formatResidentNumber(user) },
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
    </WidgetCard>
  )
}
