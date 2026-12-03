import {
  Badge,
  BentoCell,
  BentoGrid,
  DataNotice,
  DataTable,
  EmptyState,
  Pagination,
  WidgetCard,
} from '@/design-system'
import { auditLogsApi } from '@/shared/api/audit-logs'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminUserDetail, UserOpsSnapshot } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

type Props = {
  user: AdminUserDetail
  opsSnapshot?: UserOpsSnapshot
}

type AuditEvent = {
  id: string
  at: string
  title: string
  detail?: string
  tone: 'neutral' | 'success' | 'warning' | 'danger' | 'brand'
}

const PAGE_SIZE = 20

function auditActionLabel(actionType: string): string {
  const map: Record<string, string> = {
    ADMIN_COIN_CREDIT: 'Coin 지급',
    ADMIN_COIN_DEBIT: 'Coin 차감',
    SUSPEND_USER: '이용 정지',
    UNSUSPEND_USER: '정지 해제',
    WITHDRAW_USER: '탈퇴 처리',
    APPROVE_REGISTRATION: '가입 승인',
    REJECT_REGISTRATION: '가입 반려',
    APPROVE_BANK_ACCOUNT: '계좌 승인',
    REJECT_BANK_ACCOUNT: '계좌 거절',
  }
  return map[actionType] ?? actionType
}

function buildLifecycleEvents(user: AdminUserDetail): AuditEvent[] {
  const events: AuditEvent[] = []
  events.push({
    id: 'registered',
    at: user.registrationSubmittedAt,
    title: '가입 신청',
    detail: user.loginId,
    tone: 'brand',
  })
  if (user.approvedAt) {
    events.push({
      id: 'approved',
      at: user.approvedAt,
      title: '가입 승인',
      detail: user.approvedByUserId
        ? `관리자 ${user.approvedByUserId}`
        : undefined,
      tone: 'success',
    })
  }
  if (user.rejectedAt) {
    events.push({
      id: 'rejected',
      at: user.rejectedAt,
      title: '가입 반려',
      detail: user.rejectionReason ?? undefined,
      tone: 'danger',
    })
  }
  if (user.suspendedAt) {
    events.push({
      id: 'suspended',
      at: user.suspendedAt,
      title: '이용 정지',
      detail: user.suspensionReason ?? undefined,
      tone: 'warning',
    })
  }
  if (user.withdrawnAt) {
    events.push({
      id: 'withdrawn',
      at: user.withdrawnAt,
      title: '탈퇴',
      detail: user.withdrawalReason ?? undefined,
      tone: 'neutral',
    })
  }
  if (user.lastLoginAt) {
    events.push({
      id: 'last-login',
      at: user.lastLoginAt,
      title: '최근 로그인',
      tone: 'neutral',
    })
  }
  return events.sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
  )
}

/** 변경 이력 — 라이프사이클 요약 + 실감사 로그 */
export function UserAuditTab({ user, opsSnapshot }: Props) {
  const lifecycle = buildLifecycleEvents(user)
  const activities = opsSnapshot?.recentActivities ?? []
  const [page, setPage] = useState(1)

  const auditQuery = useQuery({
    queryKey: ['audit-logs', 'user', user.id, page],
    queryFn: () =>
      auditLogsApi.search({
        targetId: user.id,
        page,
        size: PAGE_SIZE,
      }),
  })

  const auditRows = auditQuery.data?.items ?? []
  const auditTotal = auditQuery.data?.pagination.totalItems ?? 0

  return (
    <div className="space-y-4">
      <DataNotice>
        위쪽은 계정 상태 요약이고, 아래는 관리자 감사 로그예요. Coin 차감(debit)
        조치는 Admin 화면에서 아직 제공하지 않아요.
      </DataNotice>

      <BentoGrid>
        <BentoCell span={6}>
          <WidgetCard
            title="상태 변경"
            description="승인·정지·탈퇴 등 계정 라이프사이클이에요."
            fill
          >
            {lifecycle.length === 0 ? (
              <EmptyState title="기록 없음" />
            ) : (
              <ol className="relative space-y-0 border-l border-border pl-4">
                {lifecycle.map((event) => (
                  <li key={event.id} className="relative pb-4 last:pb-0">
                    <span
                      className="absolute -left-[1.3125rem] top-1.5 size-2.5 rounded-full border-2 border-brand bg-surface"
                      aria-hidden
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={event.tone}>{event.title}</Badge>
                      <span className="text-caption text-text-tertiary">
                        {formatDateTime(event.at)}
                      </span>
                    </div>
                    {event.detail ? (
                      <p className="mt-1 text-sm text-text-secondary">
                        {event.detail}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </WidgetCard>
        </BentoCell>

        <BentoCell span={6}>
          <WidgetCard
            title="최근 활동"
            description="로그인·거래·전환 등 운영 스냅샷이에요."
            fill
          >
            {activities.length === 0 ? (
              <EmptyState
                title="최근 활동 없음"
                description="활동 스냅샷이 준비되면 여기에 표시돼요."
              />
            ) : (
              <ul className="divide-y divide-border">
                {activities.map((item) => (
                  <li
                    key={`${item.at}-${item.type}-${item.label}`}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-text">{item.label}</p>
                      <p className="mt-0.5 text-caption text-text-tertiary">
                        {formatDateTime(item.at)}
                      </p>
                    </div>
                    {item.amount != null ? (
                      <span className="shrink-0 text-sm font-medium tabular-nums text-text-secondary">
                        {item.amount > 0 ? '+' : ''}
                        {item.amount.toLocaleString('ko-KR')}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </WidgetCard>
        </BentoCell>
      </BentoGrid>

      <WidgetCard
        title="감사 로그"
        description="이 사용자를 대상으로 한 관리자 조치예요."
      >
        {auditQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : auditQuery.isError ? (
          <DataNotice>
            감사 로그를 불러오지 못했어요. 리더 권한이 필요할 수 있어요.
          </DataNotice>
        ) : (
          <>
            <DataTable
              rows={auditRows}
              rowKey={(row) => row.id}
              empty={<EmptyState title="감사 로그 없음" />}
              columns={[
                {
                  key: 'at',
                  header: '시각',
                  render: (row) => formatDateTime(row.createdAt),
                },
                {
                  key: 'action',
                  header: '조치',
                  render: (row) => auditActionLabel(row.actionType),
                },
                {
                  key: 'actor',
                  header: '관리자',
                  render: (row) => row.actor.loginId ?? '—',
                },
                {
                  key: 'reason',
                  header: '사유',
                  render: (row) => row.reason ?? '—',
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={auditTotal}
              onPageChange={setPage}
            />
          </>
        )}
      </WidgetCard>
    </div>
  )
}
