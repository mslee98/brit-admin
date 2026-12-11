import { DataTable, EmptyState } from '@/design-system'
import { partnerClientFieldLabel } from '@/features/partners/lib/partnersCopy'
import { auditLogsApi } from '@/shared/api/audit-logs'
import { formatApiError } from '@/shared/api/types'
import { auditActionLabel } from '@/shared/lib/auditCopy'
import { formatDateTime } from '@/shared/lib/utils'
import type { AuditLogDetail } from '@/shared/types/admin'
import type {
  PartnerClient,
  PartnerClientChangedField,
} from '@/shared/types/partner'
import { useQueries, useQuery } from '@tanstack/react-query'

const HISTORY_SIZE = 10

/** 이력에서 보여 줄 주소 항목 — 도메인 이전 확인용 */
const ADDRESS_FIELDS: PartnerClientChangedField[] = [
  'webhookUrl',
  'operationsBaseUrl',
  'origins',
]

function addressText(value: unknown): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : '없음'
  }
  return typeof value === 'string' && value ? value : '없음'
}

/** 감사 로그 before/after에서 바뀐 주소만 「항목: 이전 → 이후」로 만든다 */
function addressChanges(detail: AuditLogDetail | undefined): string[] {
  if (!detail?.afterData) return []
  const before = detail.beforeData ?? {}
  const after = detail.afterData
  return ADDRESS_FIELDS.filter(
    (field) =>
      field in after &&
      JSON.stringify(before[field] ?? null) !== JSON.stringify(after[field]),
  ).map((field) =>
    detail.beforeData
      ? `${partnerClientFieldLabel(field)}: ${addressText(before[field])} → ${addressText(after[field])}`
      : `${partnerClientFieldLabel(field)}: ${addressText(after[field])}`,
  )
}

function redirectedText(detail: AuditLogDetail | undefined): string | null {
  const count = detail?.afterData?.webhookDeliveriesRedirected
  return typeof count === 'number' && count > 0
    ? `대기 중이던 알림 ${count}건을 새 주소로 옮겼어요`
    : null
}

/** 연동 키 하나의 발급·수정·재발급·폐기 이력 (최근 10건) */
export function PartnerClientHistory({ client }: { client: PartnerClient }) {
  const listQuery = useQuery({
    queryKey: ['audit-logs', 'partner-client', client.id],
    queryFn: () =>
      auditLogsApi.search({
        targetType: 'PARTNER_CLIENT',
        targetId: client.id,
        size: HISTORY_SIZE,
      }),
  })
  const rows = listQuery.data?.items ?? []
  // 목록에는 바뀐 값이 없어 건마다 상세를 읽는다 (최대 10건)
  const details = useQueries({
    queries: rows.map((row) => ({
      queryKey: ['audit-logs', 'detail', row.id],
      queryFn: () => auditLogsApi.getDetail(row.id),
    })),
  })
  const detailById = new Map(
    details.flatMap((query) => (query.data ? [[query.data.id, query.data]] : [])),
  )

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-text">
        {client.name}{' '}
        <span className="font-mono text-xs font-normal text-text-tertiary">
          {client.clientId}
        </span>
      </p>
      {listQuery.isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : listQuery.isError ? (
        // 감사 로그는 리더·최고 관리자만 볼 수 있다
        <p className="text-sm text-text-secondary">
          {formatApiError(listQuery.error)}
        </p>
      ) : (
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          empty={<EmptyState title="변경 이력이 없어요" />}
          columns={[
            {
              key: 'at',
              header: '시각',
              render: (row) => (
                <span className="whitespace-nowrap">
                  {formatDateTime(row.createdAt)}
                </span>
              ),
            },
            {
              key: 'action',
              header: '작업',
              render: (row) => (
                <span className="whitespace-nowrap">
                  {auditActionLabel(row.actionType)}
                </span>
              ),
            },
            {
              key: 'changes',
              header: '바뀐 주소',
              render: (row) => {
                const detail = detailById.get(row.id)
                const changes = addressChanges(detail)
                const redirected = redirectedText(detail)
                if (changes.length === 0 && !redirected) {
                  return <span className="text-text-tertiary">—</span>
                }
                return (
                  <span className="block space-y-0.5 text-xs">
                    {changes.map((line) => (
                      <span key={line} className="block break-all">
                        {line}
                      </span>
                    ))}
                    {redirected ? (
                      <span className="block text-text-secondary">
                        {redirected}
                      </span>
                    ) : null}
                  </span>
                )
              },
            },
            {
              key: 'reason',
              header: '사유',
              render: (row) => row.reason ?? '—',
            },
            {
              key: 'actor',
              header: '관리자',
              hideWhenNarrow: true,
              render: (row) => row.actor.loginId ?? '—',
            },
          ]}
        />
      )}
    </div>
  )
}
