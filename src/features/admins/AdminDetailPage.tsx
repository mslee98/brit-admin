import {
  ActionMenu,
  AdminActionDrawer,
  BackLink,
  Badge,
  BentoCell,
  BentoGrid,
  Button,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  FieldHint,
  labelUserStatus,
  MetricWidget,
  PageHeader,
  Pagination,
  Section,
  Surface,
  Tabs,
  WidgetCard,
} from '@/design-system'
import {
  ActivateAdminDrawer,
  DeactivateAdminDrawer,
} from '@/features/admins/drawers/DeactivateAdminDrawer'
import {
  RevokeAdminRoleDrawer,
  RevokeAdminSessionsDrawer,
} from '@/features/admins/drawers/RevokeAdminRoleDrawer'
import { UpdateAdminPermissionsDrawer } from '@/features/admins/drawers/UpdateAdminPermissionsDrawer'
import { UpdateAdminProfileDrawer } from '@/features/admins/drawers/UpdateAdminProfileDrawer'
import {
  ADMIN_DUTY_VS_REVOKE_HINT,
  adminLabels,
} from '@/features/admins/lib/adminCopy'
import {
  adminDisplayName,
  adminDutyLabel,
  adminRoleLabel,
  auditActionLabel,
  permissionChips,
  processingHint,
} from '@/features/admins/lib/adminDisplay'
import { adminsApi } from '@/shared/api/admins'
import { auditLogsApi } from '@/shared/api/audit-logs'
import { ApiError } from '@/shared/api/types'
import { getSessionUser, isSysAdmin } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  AdminDetail,
  AuditLogDetail,
  AuditLogListItem,
} from '@/shared/types/admin'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Monitor, Shield, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: adminLabels.tabSummary },
  { id: 'permissions', label: adminLabels.tabPermissions },
  { id: 'security', label: adminLabels.tabSecurity },
  { id: 'audit', label: adminLabels.tabAudit },
] as const

type TabId = (typeof TABS)[number]['id']
type AuditMode = 'target' | 'actor'

export function AdminDetailPage() {
  const { adminId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const queryClient = useQueryClient()
  const sessionUser = getSessionUser()
  const sysAdmin = isSysAdmin(sessionUser)
  const isSelf = sessionUser?.id === adminId

  const {
    data: admin,
    isLoading,
    error,
    isError,
  } = useQuery({
    queryKey: ['admin', adminId],
    queryFn: () => adminsApi.getDetail(adminId),
    enabled: Boolean(adminId),
  })

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['admin', adminId] })
    await queryClient.invalidateQueries({ queryKey: ['admins'] })
  }

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중이에요…
      </p>
    )
  }

  if (isError && error instanceof ApiError && error.statusCode === 403) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={adminLabels.emptyForbiddenTitle}
          description="이 관리자 정보를 볼 수 없어요."
          actionLabel="목록으로"
          onAction={() => navigate('/admins')}
        />
      </div>
    )
  }

  if (!admin) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={adminLabels.emptyNotFoundTitle}
          actionLabel="목록으로"
          onAction={() => navigate('/admins')}
        />
      </div>
    )
  }

  const profile = admin.adminProfile
  const hint = processingHint({
    isActive: profile.isActive,
    activeSessionCount: admin.activeSessionCount,
  })

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/admins">← 관리자 목록</BackLink>
      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{adminDisplayName(admin)}</span>
            <Badge tone={profile.isActive ? 'success' : 'warning'}>
              {adminDutyLabel(profile.isActive)}
            </Badge>
            {profile.isLeader ? <Badge tone="brand">리더</Badge> : null}
          </span>
        }
        description={`${admin.loginId} · 최근 로그인 ${formatDateTime(admin.lastLoginAt)}`}
        actions={
          sysAdmin ? (
            <div className="flex flex-col items-end gap-1">
              <div className="flex flex-wrap justify-end gap-2">
                {!profile.isActive ? (
                  <Button
                    size="sm"
                    onClick={() =>
                      setSearchParams({ tab: 'summary', action: 'activate' })
                    }
                  >
                    다시 켜기
                  </Button>
                ) : null}
                <ActionMenu
                  items={[
                    {
                      id: 'profile',
                      label: '등급·리더 바꾸기',
                      onSelect: () =>
                        setSearchParams({ tab: 'summary', action: 'profile' }),
                    },
                    {
                      id: 'permissions',
                      label: '수익·신원 조회 권한',
                      onSelect: () =>
                        setSearchParams({
                          tab: 'summary',
                          action: 'permissions',
                        }),
                    },
                    {
                      id: 'sessions',
                      label: '로그인 강제 종료',
                      onSelect: () =>
                        setSearchParams({ tab: 'summary', action: 'sessions' }),
                    },
                    ...(profile.isActive && !isSelf
                      ? [
                          {
                            id: 'deactivate',
                            label: '일시 중지',
                            onSelect: () =>
                              setSearchParams({
                                tab: 'summary',
                                action: 'deactivate',
                              }),
                            tone: 'danger' as const,
                          },
                        ]
                      : []),
                    ...(!isSelf && admin.roles.length > 0
                      ? [
                          {
                            id: 'revoke',
                            label: '관리자 권한 빼기',
                            onSelect: () =>
                              setSearchParams({
                                tab: 'summary',
                                action: 'revoke',
                              }),
                            tone: 'danger' as const,
                          },
                        ]
                      : []),
                  ]}
                >
                  <Button variant="secondary" size="sm">
                    관리 작업 ▾
                  </Button>
                </ActionMenu>
              </div>
              {isSelf ? (
                <FieldHint tone="warning">
                  {adminLabels.selfPauseHint}
                </FieldHint>
              ) : null}
            </div>
          ) : null
        }
      />
      {!sysAdmin ? (
        <DataNotice>{adminLabels.readOnlyNotice}</DataNotice>
      ) : null}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MetricWidget
          label="역할"
          value={admin.roles.map(adminRoleLabel).join(', ') || '—'}
          icon={<Shield size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="등급"
          value={`Lv.${profile.adminLevel}`}
          icon={<UserRound size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="로그인 기기"
          value={`${admin.activeSessionCount}대`}
          icon={<Monitor size={18} strokeWidth={1.75} />}
          onClick={() => setSearchParams({ tab: 'security' })}
        />
      </div>
      <DataNotice className="mb-5">{hint}</DataNotice>

      <Tabs
        className="mb-5"
        items={[...TABS]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id })}
      />

      {tab === 'summary' ? (
        <SummaryTab
          admin={admin}
          sysAdmin={sysAdmin}
          isSelf={isSelf}
          onRefresh={refresh}
        />
      ) : null}
      {tab === 'permissions' ? (
        <PermissionsTab
          admin={admin}
          sysAdmin={sysAdmin}
          isSelf={isSelf}
          onRefresh={refresh}
        />
      ) : null}
      {tab === 'security' ? (
        <SecurityTab admin={admin} sysAdmin={sysAdmin} onRefresh={refresh} />
      ) : null}
      {tab === 'audit' ? <AuditTab adminId={admin.id} /> : null}
    </div>
  )
}

function SummaryTab({
  admin,
  sysAdmin,
  isSelf,
  onRefresh,
}: {
  admin: AdminDetail
  sysAdmin: boolean
  isSelf: boolean
  onRefresh: () => Promise<void>
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const action = searchParams.get('action')
  const [profileOpen, setProfileOpen] = useState(false)
  const [permissionsOpen, setPermissionsOpen] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [activateOpen, setActivateOpen] = useState(false)
  const [revokeRoleOpen, setRevokeRoleOpen] = useState(false)
  const [sessionsOpen, setSessionsOpen] = useState(false)

  useEffect(() => {
    if (action === 'deactivate') setDeactivateOpen(true)
    if (action === 'activate') setActivateOpen(true)
    if (action === 'profile') setProfileOpen(true)
    if (action === 'permissions') setPermissionsOpen(true)
    if (action === 'sessions') setSessionsOpen(true)
    if (action === 'revoke') setRevokeRoleOpen(true)
  }, [action])

  function clearAction() {
    setSearchParams({ tab: 'summary' }, { replace: true })
  }

  const profile = admin.adminProfile

  return (
    <>
      {sysAdmin ? (
        <DataNotice className="mb-4">{ADMIN_DUTY_VS_REVOKE_HINT}</DataNotice>
      ) : null}
      <BentoGrid>
        <BentoCell span={8}>
          <WidgetCard title={adminLabels.tabSummary}>
            <DefinitionList
              dense
              columns={2}
              items={[
                { label: '로그인 ID', value: admin.loginId },
                { label: '이름', value: admin.name ?? '—' },
                {
                  label: '사용자 상태',
                  value: labelUserStatus(admin.status),
                },
                {
                  label: '역할',
                  value: admin.roles.map(adminRoleLabel).join(', ') || '—',
                },
                { label: '등급', value: `Lv.${profile.adminLevel}` },
                { label: '리더', value: profile.isLeader ? '예' : '아니오' },
                {
                  label: '운영 상태',
                  value: adminDutyLabel(profile.isActive),
                },
                {
                  label: '로그인 기기',
                  value: `${admin.activeSessionCount}대`,
                },
                {
                  label: '최근 로그인',
                  value: formatDateTime(admin.lastLoginAt),
                },
                {
                  label: '등록일',
                  value: formatDateTime(admin.createdAt),
                },
              ]}
            />
          </WidgetCard>
        </BentoCell>
        <BentoCell span={4}>
          <WidgetCard title="조회 권한" fill>
            <DefinitionList
              dense
              items={[
                {
                  label: '수익 조회',
                  value: profile.canViewRevenue ? '허용' : '불가',
                },
                {
                  label: '신원 전체',
                  value: profile.canViewFullIdentity ? '허용' : '불가',
                },
              ]}
            />
            {isSelf ? (
              <FieldHint className="mt-3" tone="warning">
                {adminLabels.selfRevokeHint}
              </FieldHint>
            ) : null}
          </WidgetCard>
        </BentoCell>
      </BentoGrid>

      <UpdateAdminProfileDrawer
        open={profileOpen}
        admin={admin}
        onClose={() => {
          setProfileOpen(false)
          clearAction()
        }}
        onDone={onRefresh}
      />
      <UpdateAdminPermissionsDrawer
        open={permissionsOpen}
        admin={admin}
        onClose={() => {
          setPermissionsOpen(false)
          clearAction()
        }}
        onDone={onRefresh}
      />
      <DeactivateAdminDrawer
        open={deactivateOpen}
        admin={admin}
        onClose={() => {
          setDeactivateOpen(false)
          clearAction()
        }}
        onDone={onRefresh}
      />
      <ActivateAdminDrawer
        open={activateOpen}
        admin={admin}
        onClose={() => {
          setActivateOpen(false)
          clearAction()
        }}
        onDone={onRefresh}
      />
      <RevokeAdminRoleDrawer
        open={revokeRoleOpen}
        admin={admin}
        onClose={() => {
          setRevokeRoleOpen(false)
          clearAction()
        }}
        onDone={onRefresh}
      />
      <RevokeAdminSessionsDrawer
        open={sessionsOpen}
        admin={admin}
        onClose={() => {
          setSessionsOpen(false)
          clearAction()
        }}
        onDone={onRefresh}
      />
    </>
  )
}

function PermissionsTab({
  admin,
  sysAdmin,
  isSelf,
  onRefresh,
}: {
  admin: AdminDetail
  sysAdmin: boolean
  isSelf: boolean
  onRefresh: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profile = admin.adminProfile
  const chips = permissionChips(profile)

  return (
    <Surface>
      <Section
        title={adminLabels.tabPermissions}
        description="등급·리더와 수익·신원 조회 권한을 나눠 관리해요."
        actions={
          sysAdmin ? (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setProfileOpen(true)}
              >
                등급·리더 바꾸기
              </Button>
              <Button size="sm" onClick={() => setOpen(true)}>
                조회 권한 바꾸기
              </Button>
            </div>
          ) : null
        }
      >
        {isSelf && sysAdmin ? (
          <FieldHint className="mb-3" tone="warning">
            {adminLabels.selfPermissionHint}
          </FieldHint>
        ) : null}
        <DefinitionList
          columns={2}
          items={[
            { label: '등급', value: `Lv.${profile.adminLevel}` },
            { label: '리더', value: profile.isLeader ? '예' : '아니오' },
            {
              label: '수익 조회',
              value: profile.canViewRevenue ? '허용' : '불가',
            },
            {
              label: '신원 전체',
              value: profile.canViewFullIdentity ? '허용' : '불가',
            },
            {
              label: '요약',
              value: chips.length ? chips.join(', ') : '조회 권한 없음',
            },
          ]}
        />
      </Section>
      <UpdateAdminPermissionsDrawer
        open={open}
        admin={admin}
        onClose={() => setOpen(false)}
        onDone={onRefresh}
      />
      <UpdateAdminProfileDrawer
        open={profileOpen}
        admin={admin}
        onClose={() => setProfileOpen(false)}
        onDone={onRefresh}
      />
    </Surface>
  )
}

function SecurityTab({
  admin,
  sysAdmin,
  onRefresh,
}: {
  admin: AdminDetail
  sysAdmin: boolean
  onRefresh: () => Promise<void>
}) {
  const [open, setOpen] = useState(false)

  return (
    <Surface>
      <Section
        title={adminLabels.tabSecurity}
        description="로그인 기기를 확인하고 필요하면 모두 끝낼 수 있어요."
        actions={
          sysAdmin ? (
            <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
              모두 로그아웃
            </Button>
          ) : null
        }
      >
        <DefinitionList
          items={[
            {
              label: '로그인 기기',
              value: `${admin.activeSessionCount}대`,
            },
            {
              label: '최근 로그인',
              value: formatDateTime(admin.lastLoginAt),
            },
            {
              label: '운영 상태',
              value: adminDutyLabel(admin.adminProfile.isActive),
            },
          ]}
        />
      </Section>
      <RevokeAdminSessionsDrawer
        open={open}
        admin={admin}
        onClose={() => setOpen(false)}
        onDone={onRefresh}
      />
    </Surface>
  )
}

function AuditTab({ adminId }: { adminId: string }) {
  const [mode, setMode] = useState<AuditMode>('target')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit', adminId, mode, page],
    queryFn: () =>
      mode === 'target'
        ? auditLogsApi.search({
            targetType: 'ADMIN_PROFILE',
            targetId: adminId,
            page,
            size: 20,
          })
        : auditLogsApi.search({
            actorUserId: adminId,
            page,
            size: 20,
          }),
  })

  const { data: detail, isFetching: detailLoading } = useQuery({
    queryKey: ['admin-audit-detail', selectedId],
    queryFn: () => auditLogsApi.getDetail(selectedId!),
    enabled: Boolean(selectedId),
  })

  const rows = data?.items ?? []

  return (
    <Surface>
      <Section title={adminLabels.tabAudit}>
        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={mode === 'target' ? 'primary' : 'secondary'}
            onClick={() => {
              setMode('target')
              setPage(1)
            }}
          >
            {adminLabels.auditTarget}
          </Button>
          <Button
            size="sm"
            variant={mode === 'actor' ? 'primary' : 'secondary'}
            onClick={() => {
              setMode('actor')
              setPage(1)
            }}
          >
            {adminLabels.auditActor}
          </Button>
        </div>
        {isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (
          <>
            <DataTable<AuditLogListItem>
              framed={false}
              rows={rows}
              rowKey={(r) => r.id}
              onRowClick={(r) => setSelectedId(r.id)}
              columns={[
                {
                  key: 'createdAt',
                  header: '시각',
                  render: (r) => formatDateTime(r.createdAt),
                },
                {
                  key: 'action',
                  header: '행동',
                  render: (r) => auditActionLabel(r.actionType),
                },
                {
                  key: 'actor',
                  header: '수행자',
                  render: (r) => r.actor.loginId ?? r.actor.userId ?? '—',
                },
                {
                  key: 'reason',
                  header: '사유',
                  render: (r) => r.reason ?? '—',
                },
              ]}
            />
            <Pagination
              page={page}
              size={20}
              total={data?.pagination.totalItems ?? 0}
              onPageChange={setPage}
            />
          </>
        )}
      </Section>
      <AdminActionDrawer
        open={Boolean(selectedId)}
        title="변경 기록 상세"
        description={
          detail ? auditActionLabel(detail.actionType) : '불러오는 중이에요…'
        }
        size="md"
        onClose={() => setSelectedId(null)}
        footer={
          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedId(null)}
            >
              닫기
            </Button>
          </div>
        }
      >
        {detailLoading && !detail ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : detail ? (
          <AuditDetailBody detail={detail} />
        ) : null}
      </AdminActionDrawer>
    </Surface>
  )
}

function AuditDetailBody({ detail }: { detail: AuditLogDetail }) {
  return (
    <div className="space-y-4">
      <DefinitionList
        dense
        items={[
          { label: '행동', value: auditActionLabel(detail.actionType) },
          {
            label: '수행자',
            value: detail.actor.loginId ?? detail.actor.userId ?? '—',
          },
          { label: '대상 유형', value: detail.targetType },
          { label: '대상 ID', value: detail.targetId ?? '—' },
          { label: '사유', value: detail.reason ?? '—' },
          { label: 'IP', value: detail.ipAddress ?? '—' },
          { label: '시각', value: formatDateTime(detail.createdAt) },
        ]}
      />
      <div>
        <p className="mb-1 text-sm font-medium text-text-secondary">변경 전</p>
        <pre className="overflow-auto rounded-ds-sm bg-bg p-3 text-xs text-text-body">
          {JSON.stringify(detail.beforeData, null, 2)}
        </pre>
      </div>
      <div>
        <p className="mb-1 text-sm font-medium text-text-secondary">변경 후</p>
        <pre className="overflow-auto rounded-ds-sm bg-bg p-3 text-xs text-text-body">
          {JSON.stringify(detail.afterData, null, 2)}
        </pre>
      </div>
    </div>
  )
}
