import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
} from '@/design-system'
import { RegisterAdminDrawer } from '@/features/admins/drawers/RegisterAdminDrawer'
import { AdminSidePanel } from '@/features/admins/AdminSidePanel'
import {
  adminDisplayName,
  adminDutyLabel,
  adminRoleLabel,
  permissionChips,
} from '@/features/admins/lib/adminDisplay'
import { adminLabels } from '@/features/admins/lib/adminCopy'
import { adminsApi } from '@/shared/api/admins'
import { ApiError } from '@/shared/api/types'
import { canListAdmins, isSysAdmin } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { AdminListItem, AdminRole } from '@/shared/types/admin'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

type RoleFilter = AdminRole | 'ALL'
type BoolFilter = 'ALL' | 'true' | 'false'
type LevelFilter = 'ALL' | '1' | '2' | '3'

const FILTER_DEFAULTS = { keyword: '', role: 'ALL', isActive: 'ALL', adminLevel: 'ALL', isLeader: 'ALL' }
/** `selected` = 패널로 연 관리자 id — 필터·페이지를 유지한다 */
const LIST_DEFAULTS = { ...FILTER_DEFAULTS, selected: '' }

export function AdminsPage() {
  const navigate = useNavigate()
  const sysAdmin = isSysAdmin()
  const canList = canListAdmins()

  const list = useListParams(LIST_DEFAULTS)
  const keyword = list.values.keyword
  const setKeyword = (v: string) => list.set({ keyword: v })
  const role = list.values.role as RoleFilter
  const setRole = (v: string) => list.set({ role: v })
  const isActive = list.values.isActive as BoolFilter
  const setIsActive = (v: string) => list.set({ isActive: v })
  const adminLevel = list.values.adminLevel as LevelFilter
  const setAdminLevel = (v: string) => list.set({ adminLevel: v })
  const isLeader = list.values.isLeader as BoolFilter
  const setIsLeader = (v: string) => list.set({ isLeader: v })
  const page = list.page
  const setPage = list.setPage
  const [registerOpen, setRegisterOpen] = useState(false)

  const { data, isLoading, error, isError, refetch, isPlaceholderData } =
    useQuery({
    queryKey: [
      'admins',
      keyword,
      role,
      isActive,
      adminLevel,
      isLeader,
      page,
    ],
    queryFn: () =>
      adminsApi.search({
        keyword,
        role,
        isActive: isActive === 'ALL' ? 'ALL' : isActive === 'true',
        adminLevel: adminLevel === 'ALL' ? 'ALL' : Number(adminLevel),
        isLeader: isLeader === 'ALL' ? 'ALL' : isLeader === 'true',
        page,
        size: PAGE_SIZE,
      }),
    enabled: canList,
    placeholderData: keepPreviousData,
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  const selection = useListSelection({
    rows,
    rowKey: (r) => r.id,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const { selected, selectedRow } = selection


  if (!canList) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={adminLabels.pageTitle}
          description={adminLabels.pageDescription}
        />
        <EmptyState
          title={adminLabels.emptyNoPermissionTitle}
          description={adminLabels.emptyNoPermissionDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  if (isError && error instanceof ApiError && error.statusCode === 403) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={adminLabels.pageTitle}
          description={adminLabels.pageDescription}
        />
        <EmptyState
          title={adminLabels.emptyForbiddenTitle}
          description={adminLabels.emptyForbiddenDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  return (
    <ListDetailLayout
      panel={
        selected ? (
          <AdminSidePanel
            key={selected}
            adminId={selected}
            row={selectedRow}
            onClose={selection.close}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={adminLabels.pageTitle}
          actions={
            sysAdmin ? (
              <Button size="sm" onClick={() => setRegisterOpen(true)}>
                {adminLabels.promoteCta}
              </Button>
            ) : null
          }
        />
        <FilterBar onReset={() => list.set(FILTER_DEFAULTS)}>
          <SearchInput
            placeholder="로그인 ID, 이름"
            value={keyword}
            onSearch={setKeyword}
            className="max-w-xs"
          />
          <Select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as RoleFilter)
            }}
          >
            <option value="ALL">{adminLabels.filterRoleAll}</option>
            <option value="ADMIN">{adminRoleLabel('ADMIN')}</option>
            <option value="SYS_ADMIN">{adminRoleLabel('SYS_ADMIN')}</option>
          </Select>
          <Select
            value={isActive}
            onChange={(e) => {
              setIsActive(e.target.value as BoolFilter)
            }}
          >
            <option value="ALL">{adminLabels.filterDutyAll}</option>
            <option value="true">{adminLabels.metricActive}</option>
            <option value="false">{adminLabels.metricPaused}</option>
          </Select>
          <Select
            value={adminLevel}
            onChange={(e) => {
              setAdminLevel(e.target.value as LevelFilter)
            }}
          >
            <option value="ALL">{adminLabels.filterLevelAll}</option>
            <option value="1">Lv.1</option>
            <option value="2">Lv.2</option>
            <option value="3">Lv.3</option>
          </Select>
          <Select
            value={isLeader}
            onChange={(e) => {
              setIsLeader(e.target.value as BoolFilter)
            }}
          >
            <option value="ALL">{adminLabels.filterLeaderAll}</option>
            <option value="true">{adminLabels.filterLeaderYes}</option>
            <option value="false">{adminLabels.filterLeaderNo}</option>
          </Select>
        </FilterBar>
        {isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : isError ? (
          <ListError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable<AdminListItem>
              rows={rows}
              stale={isPlaceholderData}
              rowKey={(r) => r.id}
              selectedKey={selected || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(r.id)}
              columns={[
                {
                  key: 'name',
                  header: adminLabels.colAdmin,
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-text">{adminDisplayName(r)}</p>
                      <p className="text-sm text-text-tertiary">{r.loginId}</p>
                    </div>
                  ),
                },
                {
                  key: 'roles',
                  header: adminLabels.colRole,
                  render: (r) => (
                    <div className="flex flex-wrap gap-1">
                      {r.roles.map((roleName) => (
                        <Badge
                          key={roleName}
                          tone={roleName === 'SYS_ADMIN' ? 'brand' : 'neutral'}
                        >
                          {adminRoleLabel(roleName)}
                        </Badge>
                      ))}
                    </div>
                  ),
                },
                {
                  key: 'level',
                  header: adminLabels.colLevel,
                  render: (r) => `Lv.${r.adminLevel}`,
                },
                {
                  key: 'leader',
                  header: adminLabels.colLeader,
                  render: (r) => (r.isLeader ? '리더' : '—'),
                },
                {
                  key: 'perms',
                  header: adminLabels.colPerms,
                  render: (r) => {
                    const chipsList = permissionChips(r)
                    return chipsList.length ? chipsList.join(', ') : '—'
                  },
                },
                {
                  key: 'duty',
                  header: adminLabels.colDuty,
                  render: (r) => (
                    <Badge tone={r.isActive ? 'success' : 'warning'}>
                      {adminDutyLabel(r.isActive)}
                    </Badge>
                  ),
                },
                {
                  key: 'login',
                  header: adminLabels.colLastLogin,
                  render: (r) => formatDateTime(r.lastLoginAt),
                },
                {
                  key: 'created',
                  header: adminLabels.colCreated,
                  render: (r) => formatDateTime(r.createdAt),
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
            />
          </>
        )}
        <RegisterAdminDrawer
          open={registerOpen}
          onClose={() => setRegisterOpen(false)}
          onRegistered={(id) => selection.open(id)}
        />
      </div>
    </ListDetailLayout>
  )
}

