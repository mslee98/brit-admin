import {
  Badge,
  DataTable,
  EmptyState,
  LinkCell,
  WidgetCard,
} from '@/design-system'
import { partnersApi } from '@/shared/api/partners'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminUserPartnerLink } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'

type Props = {
  partnerId: string
}

/**
 * Embed 연결 사용자 목록. 담당자(members) 탭과 혼동하지 않도록 카피 구분.
 */
export function PartnerLinkedUsersWidget({ partnerId }: Props) {
  const { data = [], isLoading } = useQuery({
    queryKey: ['partner', partnerId, 'user-links'],
    queryFn: () => partnersApi.listUserLinks(partnerId),
    enabled: Boolean(partnerId),
  })

  const activeRows = data.filter((row) => row.status === 'ACTIVE')

  return (
    <WidgetCard
      title="연결 사용자"
      description="Embed로 연결된 최종 사용자예요. 담당자(멤버)와는 달라요."
      fill
    >
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <DataTable<AdminUserPartnerLink>
          rows={activeRows}
          rowKey={(r) => r.linkId}
          empty={
            <EmptyState
              icon={<Users size={28} strokeWidth={1.5} />}
              title="연결된 사용자가 없어요"
              description="Admin 또는 Embed로 연결되면 여기에 표시돼요."
            />
          }
          columns={[
            {
              key: 'user',
              header: '사용자',
              render: (r) => (
                <div>
                  <LinkCell to={`/users/${r.userId}?tab=partners`}>
                    {r.userName ?? r.userLoginId ?? r.userId}
                  </LinkCell>
                  {r.userLoginId ? (
                    <p className="text-sm text-text-tertiary">{r.userLoginId}</p>
                  ) : null}
                </div>
              ),
            },
            {
              key: 'status',
              header: '상태',
              render: () => <Badge tone="success">사용 중</Badge>,
            },
            {
              key: 'key',
              header: '업체 회원 키',
              render: (r) => (
                <span className="font-mono text-sm text-text-secondary">
                  {r.partnerUserKeyMasked}
                </span>
              ),
            },
            {
              key: 'linked',
              header: '연결',
              render: (r) => (
                <span className="text-sm text-text-secondary">
                  {formatDateTime(r.linkedAt)}
                </span>
              ),
            },
          ]}
        />
      )}
      {data.some((r) => r.status === 'UNLINKED') ? (
        <p className="mt-2 text-sm text-text-tertiary">
          해제된 연결 {data.filter((r) => r.status === 'UNLINKED').length}건은
          사용자 상세 「업체 연결」 탭에서 볼 수 있어요.
        </p>
      ) : null}
    </WidgetCard>
  )
}
