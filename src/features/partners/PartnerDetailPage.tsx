import {
  ActionMenu,
  AdminActionDrawer,
  BackLink,
  Badge,
  Button,
  ConfirmDialog,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  FormStack,
  PageHeader,
  ReasonField,
  Section,
  Tabs,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import { PartnerClientHistory } from '@/features/partners/components/PartnerClientHistory'
import { PartnerExchangesTab } from '@/features/partners/components/PartnerExchangesTab'
import { PartnerFeeAccrualsTab } from '@/features/partners/components/PartnerFeeAccrualsTab'
import { PartnerKpiRow } from '@/features/partners/components/PartnerKpiRow'
import { PartnerSettlementTab } from '@/features/partners/components/PartnerSettlementTab'
import { PartnerSummaryTab } from '@/features/partners/components/PartnerSummaryTab'
import { AssignPartnerMemberDrawer } from '@/features/partners/drawers/AssignPartnerMemberDrawer'
import { CreatePartnerClientDrawer } from '@/features/partners/drawers/CreatePartnerClientDrawer'
import {
  EditPartnerClientDrawer,
  PartnerClientUpdateResultDrawer,
} from '@/features/partners/drawers/EditPartnerClientDrawer'
import { CreatePartnerFeePolicyDrawer } from '@/features/partners/drawers/CreatePartnerFeePolicyDrawer'
import { EditPartnerCreditLimitDrawer } from '@/features/partners/drawers/EditPartnerCreditLimitDrawer'
import { EditPartnerDrawer } from '@/features/partners/drawers/EditPartnerDrawer'
import { PartnerClientWebhookTestDrawer } from '@/features/partners/drawers/PartnerClientWebhookTestDrawer'
import { PartnerStatusDrawer } from '@/features/partners/drawers/PartnerStatusDrawers'
import {
  PARTNER_REASON_CATEGORIES,
  formatFeeRateBps,
  partnerClientEnvironmentLabel,
  partnerClientFieldLabel,
  partnerClientScopeLabel,
  partnerClientStatusLabel,
  partnerClientTypeLabel,
  partnerFeePolicyPhase,
  partnerFeeTargetLabel,
  partnerLabels,
  partnerMemberRoleLabel,
  partnerStatusLabel,
  partnerStatusTone,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { ApiError, formatApiError } from '@/shared/api/types'
import { canManagePartners } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  PartnerClient,
  PartnerClientIssued,
  PartnerClientUpdated,
  PartnerFeePolicy,
  PartnerMember,
  PartnerMemberRole,
} from '@/shared/types/partner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: partnerLabels.tabSummary },
  { id: 'members', label: partnerLabels.tabMembers },
  { id: 'clients', label: partnerLabels.tabClients },
  { id: 'exchanges', label: partnerLabels.tabExchanges },
  { id: 'fees', label: partnerLabels.tabFees },
  { id: 'accruals', label: partnerLabels.tabAccruals },
  { id: 'settlement', label: partnerLabels.tabSettlement },
] as const

type TabId = (typeof TABS)[number]['id']

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export function PartnerDetailPage() {
  const { partnerId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const action = searchParams.get('action')
  const queryClient = useQueryClient()
  const toast = useToast()
  const canManage = canManagePartners()

  const [editOpen, setEditOpen] = useState(false)
  const [creditLimitOpen, setCreditLimitOpen] = useState(false)
  const [statusAction, setStatusAction] = useState<
    'suspend' | 'resume' | 'terminate' | null
  >(null)

  useEffect(() => {
    if (action === 'edit') setEditOpen(true)
    if (action === 'suspend' || action === 'resume' || action === 'terminate') {
      setStatusAction(action)
    }
  }, [action])
  const [assignMode, setAssignMode] = useState<'assign' | 'reassign' | null>(
    null,
  )
  const [removeTarget, setRemoveTarget] = useState<PartnerMember | null>(null)
  const [removeReason, setRemoveReason] = useState(EMPTY_REASON)
  const [removeError, setRemoveError] = useState('')
  const [roleTarget, setRoleTarget] = useState<PartnerMember | null>(null)
  const [nextRole, setNextRole] = useState<PartnerMemberRole>('MANAGER')
  const [roleReason, setRoleReason] = useState(EMPTY_REASON)
  const [roleError, setRoleError] = useState('')
  const [createClientOpen, setCreateClientOpen] = useState(false)
  const [issuedSecret, setIssuedSecret] = useState<PartnerClientIssued | null>(
    null,
  )
  const [editClientTarget, setEditClientTarget] = useState<PartnerClient | null>(
    null,
  )
  const [webhookTestTarget, setWebhookTestTarget] =
    useState<PartnerClient | null>(null)
  const [clientUpdateResult, setClientUpdateResult] =
    useState<PartnerClientUpdated | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<PartnerClient | null>(null)
  const [revokeReason, setRevokeReason] = useState(EMPTY_REASON)
  const [revokeError, setRevokeError] = useState('')
  const [rotateTarget, setRotateTarget] = useState<PartnerClient | null>(null)
  const [rotateReason, setRotateReason] = useState(EMPTY_REASON)
  const [rotateError, setRotateError] = useState('')
  const [createFeeOpen, setCreateFeeOpen] = useState(false)
  const [deactivateTarget, setDeactivateTarget] =
    useState<PartnerFeePolicy | null>(null)
  const [deactivateReason, setDeactivateReason] = useState(EMPTY_REASON)
  const [deactivateError, setDeactivateError] = useState('')
  const [confirmAction, setConfirmAction] = useState<
    null | 'revoke' | 'rotate' | 'remove' | 'role' | 'deactivateFee'
  >(null)

  const partnerQuery = useQuery({
    queryKey: ['partner', partnerId],
    queryFn: () => partnersApi.getDetail(partnerId),
    enabled: canManage && Boolean(partnerId),
  })

  const dashboardQuery = useQuery({
    queryKey: ['partner-dashboard', partnerId],
    queryFn: () => partnersApi.getDashboard(partnerId),
    enabled: canManage && Boolean(partnerId),
  })

  const walletQuery = useQuery({
    queryKey: ['partner-wallet', partnerId],
    queryFn: () => partnersApi.getWallet(partnerId),
    enabled: canManage && Boolean(partnerId) && tab === 'summary',
  })

  const membersQuery = useQuery({
    queryKey: ['partner-members', partnerId],
    queryFn: () => partnersApi.listMembers(partnerId),
    enabled: canManage && Boolean(partnerId) && tab === 'members',
  })

  const clientsQuery = useQuery({
    queryKey: ['partner-clients', partnerId],
    queryFn: () => partnersApi.listClients(partnerId),
    enabled: canManage && Boolean(partnerId) && tab === 'clients',
  })

  const feePoliciesQuery = useQuery({
    queryKey: ['partner-fee-policies', partnerId],
    queryFn: () => partnersApi.listFeePolicies(partnerId),
    enabled: canManage && Boolean(partnerId) && tab === 'fees',
  })

  const removeMutation = useMutation({
    mutationFn: () =>
      partnersApi.removeMember(
        partnerId,
        removeTarget!.id,
        removeReason.detail.trim(),
      ),
  })

  const roleMutation = useMutation({
    mutationFn: () =>
      partnersApi.updateMember(partnerId, roleTarget!.id, {
        role: nextRole,
        reason: roleReason.detail.trim(),
      }),
  })

  const revokeMutation = useMutation({
    mutationFn: () =>
      partnersApi.revokeClient(
        partnerId,
        revokeTarget!.id,
        revokeReason.detail.trim(),
      ),
  })

  const rotateMutation = useMutation({
    mutationFn: () =>
      partnersApi.rotateClientSecret(
        partnerId,
        rotateTarget!.id,
        rotateReason.detail.trim(),
      ),
  })

  const deactivateFeeMutation = useMutation({
    mutationFn: () =>
      partnersApi.deactivateFeePolicy(
        partnerId,
        deactivateTarget!.id,
        deactivateReason.detail.trim(),
      ),
  })

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['partner', partnerId] })
    await queryClient.invalidateQueries({
      queryKey: ['partner-dashboard', partnerId],
    })
    await queryClient.invalidateQueries({ queryKey: ['partners'] })
  }

  function clearAction() {
    const next = new URLSearchParams(searchParams)
    next.delete('action')
    setSearchParams(next, { replace: true })
  }

  if (!canManage) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={partnerLabels.emptyNoPermissionTitle}
          description={partnerLabels.emptyNoPermissionDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  if (partnerQuery.isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중이에요…
      </p>
    )
  }

  if (
    partnerQuery.isError &&
    partnerQuery.error instanceof ApiError &&
    partnerQuery.error.statusCode === 403
  ) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={partnerLabels.emptyForbiddenTitle}
          actionLabel="목록으로"
          onAction={() => navigate('/partners')}
        />
      </div>
    )
  }

  const partner = partnerQuery.data
  if (!partner) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={partnerLabels.emptyNotFoundTitle}
          actionLabel="목록으로"
          onAction={() => navigate('/partners')}
        />
      </div>
    )
  }

  const activeMembers =
    membersQuery.data?.filter((m) => m.status === 'ACTIVE') ?? []

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/partners">← 업체 목록</BackLink>
      <PageHeader
        title={partner.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge tone={partnerStatusTone[partner.status]}>
              {partnerStatusLabel(partner.status)}
            </Badge>
            <span>
              코드 {partner.code} · 수정 {formatDateTime(partner.updatedAt)}
            </span>
          </span>
        }
        actions={
          <div className="flex flex-wrap justify-end gap-2">
            {partner.status === 'SUSPENDED' ? (
              <Button
                size="sm"
                onClick={() =>
                  setSearchParams({ tab: 'summary', action: 'resume' })
                }
              >
                재개
              </Button>
            ) : null}
            <ActionMenu
              items={[
                {
                  id: 'edit',
                  label: '정보 수정',
                  onSelect: () =>
                    setSearchParams({ tab: 'summary', action: 'edit' }),
                },
                ...(partner.status === 'ACTIVE'
                  ? [
                      {
                        id: 'suspend',
                        label: '중지',
                        onSelect: () =>
                          setSearchParams({
                            tab: 'summary',
                            action: 'suspend',
                          }),
                      },
                    ]
                  : []),
                ...(partner.status !== 'TERMINATED'
                  ? [
                      {
                        id: 'terminate',
                        label: '종료',
                        onSelect: () =>
                          setSearchParams({
                            tab: 'summary',
                            action: 'terminate',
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
        }
      />

      <DataNotice className="mb-4">{partnerLabels.dashboardHint}</DataNotice>
      {!dashboardQuery.isLoading &&
      dashboardQuery.data?.setup &&
      (!dashboardQuery.data.setup.assetReady ||
        !dashboardQuery.data.setup.feePolicyReady) ? (
        <DataNotice className="mb-4">
          {!dashboardQuery.data.setup.assetReady
            ? '활성 업체 자산(예: POINT)이 없어요. Admin API로 자산을 등록해야 CHARGE가 돼요. '
            : null}
          {!dashboardQuery.data.setup.feePolicyReady ? (
            <>
              적용 가능한 수수료 정책이 없어요.{' '}
              <button
                type="button"
                className="font-medium text-brand underline"
                onClick={() => setSearchParams({ tab: 'fees' })}
              >
                수수료 탭
              </button>
              에서 등록해 주세요.
            </>
          ) : null}
        </DataNotice>
      ) : null}
      <PartnerKpiRow
        dashboard={dashboardQuery.data}
        loading={dashboardQuery.isLoading}
        onGoFees={() => setSearchParams({ tab: 'fees' })}
        onGoAccruals={(status) =>
          setSearchParams(
            status ? { tab: 'accruals', status } : { tab: 'accruals' },
          )
        }
      />

      <Tabs
        items={[...TABS]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id })}
      />

      {tab === 'summary' ? (
        <PartnerSummaryTab
          partner={partner}
          wallet={walletQuery.data}
          walletLoading={walletQuery.isLoading}
          onEdit={() => setEditOpen(true)}
          onEditCreditLimit={() => setCreditLimitOpen(true)}
          onGoTab={(next) => setSearchParams({ tab: next })}
        />
      ) : null}

      {tab === 'members' ? (
        <Section
          className="mt-5"
          title="담당자"
          actions={
            partner.status !== 'TERMINATED' ? (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => setAssignMode('assign')}>
                  연결
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAssignMode('reassign')}
                >
                  재배정
                </Button>
              </div>
            ) : null
          }
        >
          <div className="space-y-4">
            {partner.status === 'TERMINATED' ? (
              <DataNotice>
                종료된 업체는 담당자 추가가 불가하고, 역할 변경·해제만 가능해요.
              </DataNotice>
            ) : null}
            {membersQuery.isLoading ? (
              <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
            ) : (
              <DataTable
                rows={activeMembers}
                rowKey={(m) => m.id}
                empty={
                  <EmptyState
                    title="연결된 담당자가 없어요"
                    description={partnerLabels.memberActiveUserHint}
                  />
                }
                columns={[
                  {
                    key: 'loginId',
                    header: '로그인 ID',
                    render: (m) => m.loginId,
                  },
                  {
                    key: 'name',
                    header: '이름',
                    render: (m) => m.realName || m.nickname || '—',
                  },
                  {
                    key: 'role',
                    header: '역할',
                    render: (m) => partnerMemberRoleLabel(m.role),
                  },
                  {
                    key: 'joined',
                    header: '연결일',
                    render: (m) =>
                      m.joinedAt ? formatDateTime(m.joinedAt) : '—',
                  },
                  {
                    key: 'actions',
                    header: '작업',
                    render: (m) => (
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRoleTarget(m)
                            setNextRole(
                              m.role === 'OWNER' ? 'MANAGER' : 'OWNER',
                            )
                            setRoleReason(EMPTY_REASON)
                            setRoleError('')
                          }}
                        >
                          역할
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRemoveTarget(m)
                            setRemoveReason(EMPTY_REASON)
                            setRemoveError('')
                          }}
                        >
                          해제
                        </Button>
                      </div>
                    ),
                  },
                ]}
              />
            )}
          </div>
        </Section>
      ) : null}

      {tab === 'exchanges' ? <PartnerExchangesTab partnerId={partnerId} /> : null}

      {tab === 'accruals' ? (
        <PartnerFeeAccrualsTab
          // KPI에서 상태를 바꿔 들어오면 필터를 새로 시작한다
          key={searchParams.get('status') ?? 'ALL'}
          partnerId={partnerId}
          initialStatus={
            searchParams.get('status') === 'ACCRUED' ? 'ACCRUED' : undefined
          }
        />
      ) : null}

      {tab === 'settlement' ? (
        <PartnerSettlementTab
          partnerId={partnerId}
          canChangePolicy={partner.status !== 'TERMINATED'}
        />
      ) : null}

      {tab === 'fees' ? (
        <Section
          className="mt-5"
          title="수수료 정책"
          actions={
            partner.status !== 'TERMINATED' ? (
              <Button size="sm" onClick={() => setCreateFeeOpen(true)}>
                정책 등록
              </Button>
            ) : null
          }
        >
          <div className="space-y-4">
            <DataNotice>
              전환 완료 시점의 정책을 스냅샷으로 남기고, 이후 변경은 소급하지
              않아요.
            </DataNotice>
            {feePoliciesQuery.isLoading ? (
              <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
            ) : (
              <DataTable
                rows={feePoliciesQuery.data ?? []}
                rowKey={(p) => p.id}
                empty={
                  <EmptyState
                    title="등록된 수수료 정책이 없어요"
                    description={partnerLabels.feeEmptyDescription}
                  />
                }
                columns={[
                  {
                    key: 'target',
                    header: partnerLabels.feeColTarget,
                    render: (p) => partnerFeeTargetLabel(p.feeTarget),
                  },
                  {
                    key: 'rate',
                    header: partnerLabels.feeColRate,
                    render: (p) => formatFeeRateBps(p.feeRateBps),
                  },
                  {
                    key: 'fixed',
                    header: partnerLabels.feeColFixed,
                    render: (p) => p.fixedFeeAmount,
                  },
                  {
                    key: 'from',
                    header: partnerLabels.feeColFrom,
                    render: (p) => formatDateTime(p.effectiveFrom),
                  },
                  {
                    key: 'to',
                    header: partnerLabels.feeColTo,
                    render: (p) =>
                      p.effectiveTo ? formatDateTime(p.effectiveTo) : '계속',
                  },
                  {
                    key: 'status',
                    header: partnerLabels.feeColStatus,
                    render: (p) => {
                      const phase = partnerFeePolicyPhase(p)
                      return <Badge tone={phase.tone}>{phase.label}</Badge>
                    },
                  },
                  {
                    key: 'actions',
                    header: partnerLabels.feeColActions,
                    render: (p) =>
                      p.isActive ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDeactivateTarget(p)
                            setDeactivateReason(EMPTY_REASON)
                            setDeactivateError('')
                          }}
                        >
                          비활성
                        </Button>
                      ) : (
                        '—'
                      ),
                  },
                ]}
              />
            )}
          </div>
        </Section>
      ) : null}

      {tab === 'clients' ? (
        <Section
          className="mt-5"
          title={partnerLabels.tabClients}
          actions={
            partner.status !== 'TERMINATED' ? (
              <Button size="sm" onClick={() => setCreateClientOpen(true)}>
                {partnerLabels.clientIssueCta}
              </Button>
            ) : null
          }
        >
          <div className="space-y-4">
            <DataNotice>{partnerLabels.clientNotice}</DataNotice>
            {clientsQuery.isLoading ? (
              <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
            ) : (
              <DataTable
                rows={clientsQuery.data ?? []}
                rowKey={(c) => c.id}
                empty={
                  <EmptyState
                    title={partnerLabels.clientEmptyTitle}
                    description={partnerLabels.clientEmptyDescription}
                  />
                }
                columns={[
                  {
                    key: 'id',
                    header: partnerLabels.clientColId,
                    render: (c) => (
                      <span className="font-mono text-xs">{c.clientId}</span>
                    ),
                  },
                  {
                    key: 'env',
                    header: partnerLabels.clientColEnv,
                    className: 'whitespace-nowrap',
                    render: (c) =>
                      partnerClientEnvironmentLabel(c.environment),
                  },
                  {
                    key: 'type',
                    header: partnerLabels.clientColType,
                    className: 'whitespace-nowrap',
                    render: (c) => partnerClientTypeLabel(c.clientType),
                  },
                  {
                    key: 'status',
                    header: partnerLabels.clientColStatus,
                    className: 'whitespace-nowrap',
                    render: (c) => partnerClientStatusLabel(c.status),
                  },
                  {
                    key: 'scopes',
                    header: partnerLabels.clientColScopes,
                    render: (c) =>
                      c.scopes
                        .map((scope) => partnerClientScopeLabel(scope))
                        .join(', '),
                  },
                  {
                    key: 'addresses',
                    header: partnerLabels.clientColAddresses,
                    className: 'min-w-64',
                    render: (c) => (
                      <span className="block space-y-0.5 text-xs">
                        <span className="block break-all">
                          <span className="text-text-tertiary">
                            {partnerClientFieldLabel('webhookUrl')}{' '}
                          </span>
                          {c.webhookUrl ?? '없음'}
                        </span>
                        {c.processingModel === 'BRIT_OPERATIONS' ? (
                          <span className="block break-all">
                            <span className="text-text-tertiary">
                              {partnerClientFieldLabel('operationsBaseUrl')}{' '}
                            </span>
                            {c.operationsBaseUrl ?? '없음'}
                          </span>
                        ) : null}
                        <span className="block break-all">
                          <span className="text-text-tertiary">
                            {partnerClientFieldLabel('origins')}{' '}
                          </span>
                          {c.origins.length > 0 ? c.origins.join(', ') : '없음'}
                        </span>
                      </span>
                    ),
                  },
                  {
                    key: 'actions',
                    header: partnerLabels.clientColActions,
                    render: (c) =>
                      c.status === 'ACTIVE' ? (
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditClientTarget(c)}
                          >
                            {partnerLabels.clientEdit}
                          </Button>
                          {c.webhookUrl ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setWebhookTestTarget(c)}
                            >
                              {partnerLabels.clientWebhookTest}
                            </Button>
                          ) : null}
                          {c.clientType === 'SERVER' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setRotateTarget(c)
                                setRotateReason(EMPTY_REASON)
                                setRotateError('')
                              }}
                            >
                              {partnerLabels.clientRotateSecret}
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setRevokeTarget(c)
                              setRevokeReason(EMPTY_REASON)
                              setRevokeError('')
                            }}
                          >
                            {partnerLabels.clientRevoke}
                          </Button>
                        </div>
                      ) : (
                        '—'
                      ),
                  },
                ]}
              />
            )}
            {(clientsQuery.data ?? []).length > 0 ? (
              <div className="space-y-4 pt-2">
                <h3 className="text-sm font-semibold text-text">
                  {partnerLabels.clientHistoryTitle}
                </h3>
                {(clientsQuery.data ?? []).map((c) => (
                  <PartnerClientHistory key={c.id} client={c} />
                ))}
              </div>
            ) : null}
          </div>
        </Section>
      ) : null}

      <EditPartnerDrawer
        open={editOpen}
        partner={partner}
        onClose={() => {
          setEditOpen(false)
          clearAction()
        }}
      />
      <EditPartnerCreditLimitDrawer
        open={creditLimitOpen}
        partnerId={partner.id}
        wallet={walletQuery.data}
        onClose={() => setCreditLimitOpen(false)}
      />
      {statusAction ? (
        <PartnerStatusDrawer
          open
          action={statusAction}
          partner={partner}
          onClose={() => {
            setStatusAction(null)
            clearAction()
          }}
          onDone={refresh}
        />
      ) : null}
      {assignMode ? (
        <AssignPartnerMemberDrawer
          open
          partnerId={partner.id}
          mode={assignMode}
          onClose={() => setAssignMode(null)}
        />
      ) : null}

      <CreatePartnerClientDrawer
        open={createClientOpen}
        partnerId={partner.id}
        onClose={() => setCreateClientOpen(false)}
        onIssued={(issued) => setIssuedSecret(issued)}
      />
      <EditPartnerClientDrawer
        open={Boolean(editClientTarget)}
        partnerId={partner.id}
        client={editClientTarget}
        onClose={() => setEditClientTarget(null)}
        onUpdated={(result) => setClientUpdateResult(result)}
      />
      <PartnerClientWebhookTestDrawer
        partnerId={partner.id}
        client={webhookTestTarget}
        onClose={() => setWebhookTestTarget(null)}
      />
      <PartnerClientUpdateResultDrawer
        result={clientUpdateResult}
        onClose={() => setClientUpdateResult(null)}
      />

      <CreatePartnerFeePolicyDrawer
        open={createFeeOpen}
        partnerId={partner.id}
        onClose={() => setCreateFeeOpen(false)}
      />

      <AdminActionDrawer
        open={Boolean(deactivateTarget)}
        title="수수료 정책 비활성"
        description={
          deactivateTarget
            ? `${partnerFeeTargetLabel(deactivateTarget.feeTarget)} · ${formatFeeRateBps(deactivateTarget.feeRateBps)}`
            : undefined
        }
        onClose={() => setDeactivateTarget(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeactivateTarget(null)}
            >
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={
                deactivateReason.detail.trim().length < 5 ||
                deactivateFeeMutation.isPending
              }
              onClick={() => setConfirmAction('deactivateFee')}
            >
              비활성 확인
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <ReasonField
            categories={PARTNER_REASON_CATEGORIES}
            value={deactivateReason}
            onChange={setDeactivateReason}
          />
          {deactivateError ? (
            <p className="text-sm text-danger" role="alert">
              {deactivateError}
            </p>
          ) : null}
        </FormStack>
      </AdminActionDrawer>

      <AdminActionDrawer
        open={Boolean(issuedSecret)}
        title="발급 완료 — 비밀키를 저장하세요"
        description="이 화면을 닫으면 비밀키 원문을 다시 볼 수 없어요."
        onClose={() => setIssuedSecret(null)}
        footer={
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setIssuedSecret(null)}>
              확인했어요
            </Button>
          </div>
        }
      >
        {issuedSecret ? (
          <FormStack gap="4">
            <DefinitionList
              items={[
                {
                  label: '연동 ID (비밀키 아님)',
                  value: issuedSecret.clientId,
                },
                {
                  label: '환경',
                  value: partnerClientEnvironmentLabel(issuedSecret.environment),
                },
                {
                  label: '유형',
                  value: partnerClientTypeLabel(issuedSecret.clientType),
                },
                {
                  label: '비밀키',
                  value:
                    issuedSecret.apiSecretPlaintext ||
                    '웹(SDK)용은 비밀키가 없어요',
                },
                ...(issuedSecret.previousKeyExpiresAt
                  ? [
                      {
                        label: '기존 비밀키 만료',
                        value: `${formatDateTime(issuedSecret.previousKeyExpiresAt)} (그때까지 기존 키도 함께 써요)`,
                      },
                    ]
                  : []),
              ]}
            />
            <DataNotice>
              연동 ID는 SDK 설정에, 비밀키는 업체 서버 환경변수에만 넣으세요.
              Sandbox 키는 업체가 포털 「연동」 메뉴에서 직접 발급·재발급할 수
              있어요.
            </DataNotice>
          </FormStack>
        ) : null}
      </AdminActionDrawer>

      <AdminActionDrawer
        open={Boolean(rotateTarget)}
        title="비밀키 재발급"
        description={
          rotateTarget
            ? `${rotateTarget.clientId}의 기존 비밀키는 24시간 동안 함께 쓸 수 있고 그 뒤 만료돼요.`
            : undefined
        }
        onClose={() => setRotateTarget(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRotateTarget(null)}
            >
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={
                rotateReason.detail.trim().length < 5 ||
                rotateMutation.isPending
              }
              onClick={() => setConfirmAction('rotate')}
            >
              재발급 확인
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {rotateError ? (
            <p className="text-sm text-danger">{rotateError}</p>
          ) : null}
          <ReasonField
            value={rotateReason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setRotateReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <AdminActionDrawer
        open={Boolean(revokeTarget)}
        title="연동 키 폐기"
        description={
          revokeTarget
            ? `${revokeTarget.clientId}를 폐기하면 더 이상 호출할 수 없어요.`
            : undefined
        }
        onClose={() => setRevokeTarget(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRevokeTarget(null)}
            >
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={
                revokeReason.detail.trim().length < 5 ||
                revokeMutation.isPending
              }
              onClick={() => setConfirmAction('revoke')}
            >
              폐기 확인
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {revokeError ? (
            <p className="text-sm text-danger">{revokeError}</p>
          ) : null}
          <ReasonField
            value={revokeReason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setRevokeReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <AdminActionDrawer
        open={Boolean(removeTarget)}
        title="담당자 해제"
        description={
          removeTarget
            ? `${removeTarget.loginId} 연결을 종료해요.`
            : undefined
        }
        onClose={() => setRemoveTarget(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRemoveTarget(null)}
            >
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={
                removeReason.detail.trim().length < 5 ||
                removeMutation.isPending
              }
              onClick={() => setConfirmAction('remove')}
            >
              해제 확인
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {removeError ? <p className="text-sm text-danger">{removeError}</p> : null}
          <ReasonField
            value={removeReason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setRemoveReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <AdminActionDrawer
        open={Boolean(roleTarget)}
        title="역할 변경"
        description={
          roleTarget
            ? `${roleTarget.loginId} → ${partnerMemberRoleLabel(nextRole)}`
            : undefined
        }
        onClose={() => setRoleTarget(null)}
        footer={
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRoleTarget(null)}
            >
              취소
            </Button>
            <Button
              size="sm"
              disabled={
                roleReason.detail.trim().length < 5 || roleMutation.isPending
              }
              onClick={() => setConfirmAction('role')}
            >
              변경 확인
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {roleError ? <p className="text-sm text-danger">{roleError}</p> : null}
          <ReasonField
            value={roleReason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setRoleReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === 'revoke'
            ? '연동 키를 폐기할까요?'
            : confirmAction === 'rotate'
              ? '비밀키를 재발급할까요?'
              : confirmAction === 'remove'
                ? '담당자를 해제할까요?'
                : confirmAction === 'role'
                  ? '역할을 변경할까요?'
                  : '수수료 정책을 비활성할까요?'
        }
        description={
          confirmAction === 'revoke'
            ? '폐기하면 이 키로는 더 이상 호출할 수 없어요.'
            : confirmAction === 'rotate'
              ? '새 비밀키를 발급해요. 기존 비밀키는 24시간 뒤 만료되니 그 안에 업체 서버에 반영해 주세요.'
              : confirmAction === 'remove'
                ? '해당 담당자 연결이 종료돼요.'
                : confirmAction === 'role'
                  ? `${roleTarget?.loginId ?? ''} → ${partnerMemberRoleLabel(nextRole)}`
                  : '활성 정책이 꺼지고 새 정책이 필요할 수 있어요.'
        }
        confirmLabel="확정"
        danger={
          confirmAction === 'revoke' ||
          confirmAction === 'rotate' ||
          confirmAction === 'remove' ||
          confirmAction === 'deactivateFee'
        }
        outcomes={
          confirmAction === 'revoke'
            ? ['연동 호출이 즉시 막혀요.', '새 키가 필요하면 다시 발급하세요.']
            : confirmAction === 'rotate'
              ? [
                  '기존 비밀키는 바로 쓸 수 없어요.',
                  '새 비밀키는 이번 화면에만 보여요.',
                ]
              : confirmAction === 'remove'
                ? ['해당 사용자는 이 업체 담당에서 빠져요.']
                : confirmAction === 'role'
                  ? ['변경 후 담당자 권한이 바로 바뀌어요.']
                  : ['비활성 정책은 새 거래에 적용되지 않아요.']
        }
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          try {
            if (confirmAction === 'revoke') {
              await revokeMutation.mutateAsync()
              await queryClient.invalidateQueries({
                queryKey: ['partner-clients', partnerId],
              })
              toast.success('연동 키를 폐기했어요.')
              setRevokeTarget(null)
            } else if (confirmAction === 'rotate') {
              const issued = await rotateMutation.mutateAsync()
              await queryClient.invalidateQueries({
                queryKey: ['partner-clients', partnerId],
              })
              setRotateTarget(null)
              setIssuedSecret(issued)
              toast.success('비밀키를 재발급했어요.')
            } else if (confirmAction === 'remove') {
              await removeMutation.mutateAsync()
              await queryClient.invalidateQueries({
                queryKey: ['partner-members', partnerId],
              })
              toast.success('담당자를 해제했어요.')
              setRemoveTarget(null)
            } else if (confirmAction === 'role') {
              await roleMutation.mutateAsync()
              await queryClient.invalidateQueries({
                queryKey: ['partner-members', partnerId],
              })
              toast.success('역할을 변경했어요.')
              setRoleTarget(null)
            } else if (confirmAction === 'deactivateFee') {
              await deactivateFeeMutation.mutateAsync()
              await queryClient.invalidateQueries({
                queryKey: ['partner-fee-policies', partnerId],
              })
              await queryClient.invalidateQueries({
                queryKey: ['partner-dashboard', partnerId],
              })
              setDeactivateTarget(null)
              toast.success('수수료 정책을 비활성했어요.')
            }
            setConfirmAction(null)
          } catch (err) {
            const message = formatApiError(err)
            if (confirmAction === 'revoke') setRevokeError(message)
            else if (confirmAction === 'rotate') setRotateError(message)
            else if (confirmAction === 'remove') setRemoveError(message)
            else if (confirmAction === 'role') setRoleError(message)
            else if (confirmAction === 'deactivateFee') {
              setDeactivateError(message)
            }
            throw err
          }
        }}
      />
    </div>
  )
}
