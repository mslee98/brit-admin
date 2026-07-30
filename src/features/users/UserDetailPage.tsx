import {
  ActionDialog,
  BackLink,
  Badge,
  Button,
  ConfirmDialog,
  DefinitionList,
  EmptyState,
  PageHeader,
  Section,
  Surface,
  Tabs,
  UserStatusBadge,
} from '@/design-system'
import { formatApiError } from '@/shared/api/types'
import { usersApi } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type { AdminUserDetail } from '@/shared/types/user'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'profile', label: '기본 정보' },
  { id: 'accounts', label: '계좌' },
  { id: 'coins', label: '코인' },
  { id: 'trades', label: '거래' },
  { id: 'partners', label: '업체' },
  { id: 'security', label: '보안' },
] as const

type TabId = (typeof TABS)[number]['id']

export function UserDetailPage() {
  const { userId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'profile'
  const queryClient = useQueryClient()

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => usersApi.getDetail(userId),
    enabled: Boolean(userId),
  })

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중…
      </p>
    )
  }

  if (!user) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title="사용자를 찾을 수 없습니다"
          actionLabel="목록으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  const roles = user.roles ?? []

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/users">← 사용자 목록</BackLink>
      <PageHeader
        title={user.name}
        description={`${user.loginId}${user.nickname ? ` · @${user.nickname}` : ''}`}
        actions={<UserStatusBadge status={user.status} />}
      />

      <Tabs
        className="mb-5"
        items={[...TABS]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id })}
      />

      {tab === 'profile' ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
          <Surface>
            <Section title="프로필">
              <DefinitionList
                columns={2}
                items={[
                  { label: '휴대전화', value: maskPhone(user.phoneE164) },
                  {
                    label: '주민등록번호',
                    value: user.residentRegistrationNumberMasked,
                  },
                  { label: '생년월일', value: user.birthDate },
                  {
                    label: '성별',
                    value: user.genderCode === 'M' ? '남' : '여',
                  },
                  { label: '통신사', value: user.mobileCarrier },
                  {
                    label: '역할',
                    value: roles.length ? roles.join(', ') : '—',
                  },
                  {
                    label: '가입 제출',
                    value: formatDateTime(user.registrationSubmittedAt),
                  },
                  {
                    label: '최근 로그인',
                    value: formatDateTime(user.lastLoginAt),
                  },
                  {
                    label: '승인 시각',
                    value: formatDateTime(user.approvedAt),
                  },
                  {
                    label: '반려 사유',
                    value: user.rejectionReason ?? '—',
                  },
                  {
                    label: '정지 사유',
                    value: user.suspensionReason ?? '—',
                  },
                  {
                    label: '탈퇴 사유',
                    value: user.withdrawalReason ?? '—',
                  },
                ]}
              />
              {roles.length ? (
                <div className="mt-4 flex flex-wrap gap-1">
                  {roles.map((r) => (
                    <Badge key={r}>{r}</Badge>
                  ))}
                </div>
              ) : null}
            </Section>
          </Surface>
          <UserActionsPanel
            user={user}
            onChanged={async () => {
              await queryClient.invalidateQueries({ queryKey: ['user', userId] })
              await queryClient.invalidateQueries({ queryKey: ['users'] })
            }}
          />
        </div>
      ) : (
        <Surface>
          <EmptyState
            title={`${TABS.find((t) => t.id === tab)?.label ?? ''} 연동 예정`}
            description="샘플 골격 단계에서는 기본 정보·운영 조치만 제공합니다. 잔액 직접 수정은 제공하지 않습니다."
          />
          {tab === 'coins' ? (
            <p className="mt-2 text-center text-caption text-text-tertiary">
              코인 변경은 향후 「원장 보정 요청」으로만 처리됩니다.
            </p>
          ) : null}
        </Surface>
      )}
    </div>
  )
}

function UserActionsPanel({
  user,
  onChanged,
}: {
  user: AdminUserDetail
  onChanged: () => Promise<void>
}) {
  const [suspendOpen, setSuspendOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [unsuspendOpen, setUnsuspendOpen] = useState(false)
  const [dialogError, setDialogError] = useState('')

  const suspend = useMutation({
    mutationFn: (reason: string) => usersApi.suspend(user.id, reason),
    onSuccess: onChanged,
  })

  const unsuspend = useMutation({
    mutationFn: () => usersApi.unsuspend(user.id),
    onSuccess: onChanged,
  })

  const withdraw = useMutation({
    mutationFn: (reason: string) => usersApi.withdraw(user.id, reason),
    onSuccess: onChanged,
  })

  return (
    <Surface>
      <Section
        title="관리자 행동"
        description="목적이 명확한 조치만 허용합니다. 잔액 직접 수정은 없습니다."
      >
        <div className="flex flex-col gap-2">
          {user.status === 'ACTIVE' ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setDialogError('')
                setSuspendOpen(true)
              }}
            >
              사용자 정지
            </Button>
          ) : null}
          {user.status === 'SUSPENDED' ? (
            <Button
              size="sm"
              onClick={() => {
                setDialogError('')
                setUnsuspendOpen(true)
              }}
            >
              정지 해제
            </Button>
          ) : null}
          {user.status !== 'WITHDRAWN' && user.status !== 'PENDING' ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setDialogError('')
                setWithdrawOpen(true)
              }}
            >
              강제 탈퇴
            </Button>
          ) : null}
          {user.status === 'PENDING' ? (
            <Link
              to={`/users/approvals/${user.id}`}
              className="inline-flex items-center justify-center rounded-ds-sm bg-brand px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-hover"
            >
              가입 승인으로 이동
            </Link>
          ) : null}
          <Button variant="ghost" size="sm" disabled>
            원장 보정 요청 (예정)
          </Button>
        </div>
      </Section>

      <ActionDialog
        open={suspendOpen}
        title="사용자 정지"
        description="정지 시 세션이 만료되고 로그인이 차단됩니다."
        confirmLabel="정지"
        danger
        reasonRequired
        reasonLabel="정지 사유"
        error={dialogError}
        onClose={() => setSuspendOpen(false)}
        onConfirm={async (reason) => {
          setDialogError('')
          try {
            await suspend.mutateAsync(reason)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />
      <ActionDialog
        open={withdrawOpen}
        title="강제 탈퇴"
        description="되돌리기 어려운 조치입니다."
        confirmLabel="탈퇴 처리"
        danger
        reasonRequired
        reasonLabel="탈퇴 사유"
        error={dialogError}
        onClose={() => setWithdrawOpen(false)}
        onConfirm={async (reason) => {
          setDialogError('')
          try {
            await withdraw.mutateAsync(reason)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />
      <ConfirmDialog
        open={unsuspendOpen}
        title="정지를 해제할까요?"
        description="사용자가 다시 로그인할 수 있습니다."
        confirmLabel="해제"
        error={dialogError}
        onClose={() => setUnsuspendOpen(false)}
        onConfirm={async () => {
          setDialogError('')
          try {
            await unsuspend.mutateAsync()
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />
    </Surface>
  )
}
