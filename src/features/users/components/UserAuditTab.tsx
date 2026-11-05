import {
  Badge,
  BentoCell,
  BentoGrid,
  DataNotice,
  EmptyState,
  SampleBadge,
  WidgetCard,
} from '@/design-system'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminUserDetail, UserOpsSnapshot } from '@/shared/types/user'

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

/**
 * 변경 이력 — 상태 전이(승인/정지/탈퇴) + 최근 활동. 전용 감사 로그 API 전 골격.
 */
export function UserAuditTab({ user, opsSnapshot }: Props) {
  const provisional = Boolean(opsSnapshot?.provisional)
  const lifecycle = buildLifecycleEvents(user)
  const activities = opsSnapshot?.recentActivities ?? []

  return (
    <div className="space-y-4">
      <DataNotice>
        전용 감사 로그 API 연동 전이에요. 지금은 회원 상태 전이와 최근 활동
        스냅샷으로 구성해요.
        {provisional ? (
          <>
            {' '}
            활동은 <SampleBadge className="align-middle">샘플</SampleBadge> 일
            수 있어요.
          </>
        ) : null}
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
    </div>
  )
}
