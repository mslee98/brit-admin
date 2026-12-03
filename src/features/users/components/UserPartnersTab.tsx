import {
  Badge,
  DataTable,
  EmptyState,
  FilterBar,
  LinkCell,
  Select,
  WidgetCard,
} from '@/design-system'
import { usersApi } from '@/shared/api/users'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  AdminUserPartnerLink,
  UserPartnerLinkStatus,
} from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { Building2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  userId: string
}

type StatusFilter = 'ACTIVE' | 'ALL'

/**
 * Embed 사용자↔업체 연결 (user_partner_links). 담당자(members)와 별개.
 */
export function UserPartnersTab({ userId }: Props) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE')

  const { data = [], isLoading } = useQuery({
    queryKey: ['user', userId, 'partner-links'],
    queryFn: () => usersApi.listPartnerLinks(userId),
    enabled: Boolean(userId),
  })

  const rows = useMemo(() => {
    if (statusFilter === 'ALL') return data
    return data.filter((row) => row.status === 'ACTIVE')
  }, [data, statusFilter])

  return (
    <div className="space-y-4">
      <WidgetCard
        title="연결된 업체"
        description="Embed·충전/환전에 쓰는 사용자↔업체 연결이에요. 포털 담당자(멤버)와는 달라요."
        action={
          <Link
            to="/partners"
            className="text-sm font-medium text-brand hover:underline"
          >
            업체 목록
          </Link>
        }
      >
        <FilterBar
          onReset={() => setStatusFilter('ACTIVE')}
          className="mb-3"
        >
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="max-w-[10rem]"
          >
            <option value="ACTIVE">사용 중만</option>
            <option value="ALL">전체(해제 포함)</option>
          </Select>
        </FilterBar>

        {isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (
          <DataTable<AdminUserPartnerLink>
            rows={rows}
            rowKey={(r) => r.linkId}
            empty={
              <EmptyState
                icon={<Building2 size={28} strokeWidth={1.5} />}
                title="연결된 업체가 없어요"
                description="사용자가 Embed로 업체를 연결하면 여기에 표시돼요."
              />
            }
            columns={[
              {
                key: 'partner',
                header: '업체',
                render: (r) => (
                  <div>
                    <LinkCell to={`/partners/${r.partnerId}`}>
                      {r.partnerName}
                    </LinkCell>
                    <p className="text-sm text-text-tertiary">{r.partnerCode}</p>
                  </div>
                ),
              },
              {
                key: 'status',
                header: '상태',
                render: (r) => <LinkStatusBadge status={r.status} />,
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
              {
                key: 'unlinked',
                header: '해제',
                render: (r) => (
                  <span className="text-sm text-text-tertiary">
                    {r.unlinkedAt ? formatDateTime(r.unlinkedAt) : '—'}
                  </span>
                ),
              },
            ]}
          />
        )}
      </WidgetCard>
    </div>
  )
}

function LinkStatusBadge({ status }: { status: UserPartnerLinkStatus }) {
  return (
    <Badge tone={status === 'ACTIVE' ? 'success' : 'neutral'}>
      {status === 'ACTIVE' ? '사용 중' : '해제됨'}
    </Badge>
  )
}
