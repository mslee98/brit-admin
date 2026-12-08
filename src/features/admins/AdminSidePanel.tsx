import {
  ActionMenu,
  Badge,
  Button,
  DefinitionList,
  labelUserStatus,
  OutcomeNotice,
  PanelLoadState,
  PanelSection,
  SidePanel,
  type ActionMenuItem,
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
import { adminLabels } from '@/features/admins/lib/adminCopy'
import {
  adminDisplayName,
  adminDutyLabel,
  adminRoleLabel,
  processingHint,
} from '@/features/admins/lib/adminDisplay'
import { adminsApi } from '@/shared/api/admins'
import { getSessionUser, isSysAdmin } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminListItem } from '@/shared/types/admin'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Drawer =
  | 'profile'
  | 'permissions'
  | 'sessions'
  | 'deactivate'
  | 'activate'
  | 'revoke'
  | null

/**
 * 관리자 목록 옆 패널 — 요약 + 관리 작업.
 * 작업은 360 화면과 같은 Drawer(사유 → 확인)를 연다. 감사 로그는 ↗ 360.
 */
export function AdminSidePanel({
  adminId,
  row,
  onClose,
}: {
  adminId: string
  row?: AdminListItem
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const sessionUser = getSessionUser()
  const sysAdmin = isSysAdmin(sessionUser)
  const isSelf = sessionUser?.id === adminId
  const [drawer, setDrawer] = useState<Drawer>(null)

  const query = useQuery({
    queryKey: ['admin', adminId],
    queryFn: () => adminsApi.getDetail(adminId),
  })
  const admin = query.data

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', adminId] }),
      queryClient.invalidateQueries({ queryKey: ['admins'] }),
    ])
  }

  const name = admin ? adminDisplayName(admin) : row ? adminDisplayName(row) : null
  const isActive = admin?.adminProfile.isActive ?? row?.isActive
  const frame = {
    label: '관리자',
    eyebrow: `관리자 · ${admin?.loginId ?? row?.loginId ?? ''}`,
    title: name ?? '불러오는 중이에요…',
    meta:
      isActive === undefined ? null : (
        <>
          <Badge tone={isActive ? 'success' : 'warning'}>
            {adminDutyLabel(isActive)}
          </Badge>
          {(admin?.adminProfile.isLeader ?? row?.isLeader) ? (
            <Badge tone="brand">리더</Badge>
          ) : null}
        </>
      ),
    onClose,
    expandTo: `/admins/${adminId}`,
  }

  if (!admin) {
    return (
      <SidePanel {...frame}>
        <PanelLoadState
          error={query.isError ? query.error : null}
          errorTitle="관리자를 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </SidePanel>
    )
  }

  const profile = admin.adminProfile
  const menu: ActionMenuItem[] = [
    { id: 'profile', label: '등급·리더 바꾸기', onSelect: () => setDrawer('profile') },
    {
      id: 'permissions',
      label: '수익·신원 조회 권한',
      onSelect: () => setDrawer('permissions'),
    },
    { id: 'sessions', label: '로그인 강제 종료', onSelect: () => setDrawer('sessions') },
    ...(profile.isActive && !isSelf
      ? [
          {
            id: 'deactivate',
            label: '일시 중지',
            tone: 'danger' as const,
            onSelect: () => setDrawer('deactivate'),
          },
        ]
      : []),
    ...(!isSelf && admin.roles.length > 0
      ? [
          {
            id: 'revoke',
            label: '관리자 권한 빼기',
            tone: 'danger' as const,
            onSelect: () => setDrawer('revoke'),
          },
        ]
      : []),
  ]

  const footer = sysAdmin ? (
    <>
      <ActionMenu items={menu} side="top">
        <Button variant="weak" size="lg">
          관리 작업 ▾
        </Button>
      </ActionMenu>
      {!profile.isActive ? (
        <Button variant="secondary" size="lg" onClick={() => setDrawer('activate')}>
          다시 켜기
        </Button>
      ) : null}
    </>
  ) : null
  const footerHint = !sysAdmin ? (
    <span>{adminLabels.readOnlyNotice}</span>
  ) : isSelf ? (
    <span>{adminLabels.selfPauseHint}</span>
  ) : null

  const hint = processingHint({
    isActive: profile.isActive,
    activeSessionCount: admin.activeSessionCount,
  })
  const needsAttention =
    !profile.isActive || admin.activeSessionCount >= 5

  return (
    <>
      <SidePanel {...frame} footer={footer} footerHint={footerHint}>
        <div className="flex flex-col gap-5">
          {needsAttention ? (
            <OutcomeNotice tone="warning" title="확인할 것" items={[hint]} />
          ) : null}

          <PanelSection title="역할·등급">
            <DefinitionList
              dense
              items={[
                {
                  label: '역할',
                  value: admin.roles.map(adminRoleLabel).join(', ') || '—',
                },
                { label: '등급', value: `Lv.${profile.adminLevel}` },
                { label: '리더', value: profile.isLeader ? '예' : '아니오' },
                { label: '운영 상태', value: adminDutyLabel(profile.isActive) },
              ]}
            />
          </PanelSection>

          <PanelSection title="조회 권한">
            <DefinitionList
              dense
              items={[
                { label: '수익 조회', value: profile.canViewRevenue ? '허용' : '불가' },
                {
                  label: '신원 전체',
                  value: profile.canViewFullIdentity ? '허용' : '불가',
                },
              ]}
            />
          </PanelSection>

          <PanelSection title="계정">
            <DefinitionList
              dense
              items={[
                { label: '이름', value: admin.name ?? '—' },
                { label: '사용자 상태', value: labelUserStatus(admin.status) },
                { label: '로그인 기기', value: `${admin.activeSessionCount}대` },
                { label: '최근 로그인', value: formatDateTime(admin.lastLoginAt) },
                { label: '등록일', value: formatDateTime(admin.createdAt) },
              ]}
            />
          </PanelSection>
        </div>
      </SidePanel>

      <UpdateAdminProfileDrawer
        open={drawer === 'profile'}
        admin={admin}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <UpdateAdminPermissionsDrawer
        open={drawer === 'permissions'}
        admin={admin}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <RevokeAdminSessionsDrawer
        open={drawer === 'sessions'}
        admin={admin}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <DeactivateAdminDrawer
        open={drawer === 'deactivate'}
        admin={admin}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <ActivateAdminDrawer
        open={drawer === 'activate'}
        admin={admin}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <RevokeAdminRoleDrawer
        open={drawer === 'revoke'}
        admin={admin}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
    </>
  )
}
