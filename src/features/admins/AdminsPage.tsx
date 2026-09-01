import {
  Badge,
  Button,
  DataNotice,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  LinkCell,
  PageHeader,
  Pagination,
  Select,
  SummaryMetricCard,
} from '@/design-system'
import { RegisterAdminDrawer } from '@/features/admins/drawers/RegisterAdminDrawer'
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
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

type RoleFilter = AdminRole | 'ALL'
type BoolFilter = 'ALL' | 'true' | 'false'
type LevelFilter = 'ALL' | '1' | '2' | '3'

export function AdminsPage() {
  const navigate = useNavigate()
  const sysAdmin = isSysAdmin()
  const canList = canListAdmins()

  const [keyword, setKeyword] = useState('')
  const [role, setRole] = useState<RoleFilter>('ALL')
  const [isActive, setIsActive] = useState<BoolFilter>('ALL')
  const [adminLevel, setAdminLevel] = useState<LevelFilter>('ALL')
  const [isLeader, setIsLeader] = useState<BoolFilter>('ALL')
  const [page, setPage] = useState(1)
  const [registerOpen, setRegisterOpen] = useState(false)

  const { data, isLoading, error, isError } = useQuery({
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
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0
  const counts = useMemo(() => {
    const totalCount = rows.length
    const activeCount = rows.filter((r) => r.isActive).length
    const inactiveCount = rows.filter((r) => !r.isActive).length
    const sysCount = rows.filter((r) => r.roles.includes('SYS_ADMIN')).length
    return { totalCount, activeCount, inactiveCount, sysCount }
  }, [rows])

  const chips = getActiveChips({ keyword, role, isActive, adminLevel, isLeader })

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
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={adminLabels.pageTitle}
        description={adminLabels.pageDescription}
        actions={
          sysAdmin ? (
            <Button size="sm" onClick={() => setRegisterOpen(true)}>
              {adminLabels.promoteCta}
            </Button>
          ) : null
        }
      />
      <DataNotice>
        {adminLabels.listNotice} 요약 숫자는{' '}
        <strong className="font-medium text-text">현재 페이지</strong> 기준이에요.
      </DataNotice>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SummaryMetricCard
          label={adminLabels.metricAll}
          value={counts.totalCount}
          hint="현재 페이지"
          selected={isActive === 'ALL' && role === 'ALL'}
          onClick={() => {
            setIsActive('ALL')
            setRole('ALL')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={adminLabels.metricActive}
          value={counts.activeCount}
          hint="현재 페이지"
          selected={isActive === 'true'}
          onClick={() => {
            setIsActive('true')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={adminLabels.metricPaused}
          value={counts.inactiveCount}
          hint="현재 페이지"
          selected={isActive === 'false'}
          onClick={() => {
            setIsActive('false')
            setPage(1)
          }}
        />
        <SummaryMetricCard
          label={adminLabels.metricSysAdmin}
          value={counts.sysCount}
          hint="현재 페이지"
          selected={role === 'SYS_ADMIN'}
          onClick={() => {
            setRole('SYS_ADMIN')
            setPage(1)
          }}
        />
      </div>
      <FilterBar
        onReset={() => {
          setKeyword('')
          setRole('ALL')
          setIsActive('ALL')
          setAdminLevel('ALL')
          setIsLeader('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder="로그인 ID, 이름"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          className="max-w-xs"
        />
        <Select
          value={role}
          onChange={(e) => {
            setRole(e.target.value as RoleFilter)
            setPage(1)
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
            setPage(1)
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
            setPage(1)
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
            setPage(1)
          }}
        >
          <option value="ALL">{adminLabels.filterLeaderAll}</option>
          <option value="true">{adminLabels.filterLeaderYes}</option>
          <option value="false">{adminLabels.filterLeaderNo}</option>
        </Select>
      </FilterBar>
      {chips.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <span
              key={chip}
              className="inline-flex h-8 items-center rounded-full border border-border px-3 text-sm text-text-secondary"
            >
              {chip}
            </span>
          ))}
        </div>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <>
          <DataTable<AdminListItem>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/admins/${r.id}`)}
            columns={[
              {
                key: 'name',
                header: adminLabels.colAdmin,
                render: (r) => (
                  <LinkCell to={`/admins/${r.id}`}>
                    <span className="font-medium">{adminDisplayName(r)}</span>
                    <span className="mt-0.5 block text-xs text-text-tertiary">
                      {r.loginId}
                    </span>
                  </LinkCell>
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
        onRegistered={(id) => navigate(`/admins/${id}`)}
      />
    </div>
  )
}

function getActiveChips(input: {
  keyword: string
  role: RoleFilter
  isActive: BoolFilter
  adminLevel: LevelFilter
  isLeader: BoolFilter
}): string[] {
  const chips: string[] = []
  if (input.keyword.trim()) chips.push(`검색: ${input.keyword.trim()}`)
  if (input.role !== 'ALL') chips.push(adminRoleLabel(input.role))
  if (input.isActive === 'true') chips.push(adminLabels.metricActive)
  if (input.isActive === 'false') chips.push(adminLabels.metricPaused)
  if (input.adminLevel !== 'ALL') chips.push(`Lv.${input.adminLevel}`)
  if (input.isLeader === 'true') chips.push(adminLabels.filterLeaderYes)
  if (input.isLeader === 'false') chips.push(adminLabels.filterLeaderNo)
  return chips
}
