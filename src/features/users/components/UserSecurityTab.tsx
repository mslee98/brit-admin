import {
  Badge,
  BentoCell,
  BentoGrid,
  Button,
  DataNotice,
  DefinitionList,
  SampleBadge,
  WidgetCard,
} from '@/design-system'
import { formatOpsCount } from '@/features/users/lib/opsFormat'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminUserDetail, UserOpsSnapshot } from '@/shared/types/user'

type Props = {
  user: AdminUserDetail
  opsSnapshot?: UserOpsSnapshot
  onTerminateSessions: () => void
  onSuspend: () => void
  onUnsuspend: () => void
}

/**
 * 로그인 기기·보안 — 탈취·공유 의심 시 즉시 끊고, PIN·정지 상태를 확인.
 */
export function UserSecurityTab({
  user,
  opsSnapshot,
  onTerminateSessions,
  onSuspend,
  onUnsuspend,
}: Props) {
  const provisional = Boolean(opsSnapshot?.provisional)
  const sessions = opsSnapshot?.activeSessions
  const needsPin = Boolean(opsSnapshot?.needsPinUnlock)

  return (
    <div className="space-y-4">
      {provisional ? (
        <DataNotice>
          로그인 기기 수·PIN 신호는{' '}
          <SampleBadge className="align-middle">샘플</SampleBadge> 일 수
          있어요. 전부 종료는 실제 API가 있으면 반영돼요.
        </DataNotice>
      ) : null}

      <BentoGrid>
        <BentoCell span={6}>
          <WidgetCard
            title="로그인 기기"
            description="지금 로그인된 기기·앱이에요. 이상 접속이 의심되면 전부 종료하세요."
            action={
              <Button variant="danger" size="sm" onClick={onTerminateSessions}>
                로그인 기기 전부 종료
              </Button>
            }
            fill
          >
            <DefinitionList
              dense
              items={[
                {
                  label: '로그인된 기기',
                  value: formatOpsCount(sessions, '대'),
                },
                {
                  label: '최근 로그인',
                  value: user.lastLoginAt
                    ? formatDateTime(user.lastLoginAt)
                    : '없음',
                },
                {
                  label: '로그인 ID',
                  value: user.loginId,
                },
              ]}
            />
            <p className="mt-3 text-sm text-text-secondary">
              기기별 목록·개별 종료는 준비 중이에요. 지금은 전부 종료만
              지원해요.
            </p>
          </WidgetCard>
        </BentoCell>

        <BentoCell span={6}>
          <WidgetCard
            title="계정 보안"
            description="PIN·정지·비밀번호 관련 운영 신호예요."
            fill
          >
            <DefinitionList
              dense
              items={[
                {
                  label: 'PIN 잠금',
                  value: (
                    <Badge tone={needsPin ? 'warning' : 'success'}>
                      {needsPin ? '해제 필요' : '정상'}
                    </Badge>
                  ),
                },
                {
                  label: '이용 정지',
                  value:
                    user.status === 'SUSPENDED' ? (
                      <Badge tone="danger">정지 중</Badge>
                    ) : (
                      <Badge tone="success">해당 없음</Badge>
                    ),
                },
                {
                  label: '정지 사유',
                  value: user.suspensionReason ?? '—',
                },
                {
                  label: '정지 일시',
                  value: formatDateTime(user.suspendedAt),
                },
                {
                  label: '비밀번호 초기화',
                  value: '준비 중',
                },
              ]}
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {user.status === 'ACTIVE' ? (
                <Button variant="danger" size="sm" onClick={onSuspend}>
                  이용 정지
                </Button>
              ) : null}
              {user.status === 'SUSPENDED' ? (
                <Button size="sm" onClick={onUnsuspend}>
                  이용 재개
                </Button>
              ) : null}
            </div>
          </WidgetCard>
        </BentoCell>
      </BentoGrid>
    </div>
  )
}
