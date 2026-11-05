import {
  ActionMenu,
  BackLink,
  Badge,
  BentoCell,
  BentoGrid,
  Button,
  DataNotice,
  DefinitionList,
  EmptyState,
  FieldHint,
  MetricWidget,
  OutcomeNotice,
  PageHeader,
  WidgetCard,
  Tabs,
} from '@/design-system'
import {
  ActivateBankDrawer,
  DeactivateBankDrawer,
} from '@/features/banks/drawers/BankStatusDrawers'
import { EditBankDrawer } from '@/features/banks/drawers/EditBankDrawer'
import { BankIcon } from '@/features/banks/lib/BankIcon'
import {
  bankLabels,
  bankStatusLabel,
  formatDailyMaintenance,
} from '@/features/banks/lib/banksCopy'
import { banksApi } from '@/shared/api/banks'
import { ApiError } from '@/shared/api/types'
import { canListBanks, canWriteBanks } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, Hash, Power } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: bankLabels.tabSummary },
  { id: 'maintenance', label: bankLabels.tabMaintenance },
] as const

type TabId = (typeof TABS)[number]['id']

export function BankDetailPage() {
  const { bankId: bankIdParam = '' } = useParams()
  const bankId = Number(bankIdParam)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const action = searchParams.get('action')
  const queryClient = useQueryClient()
  const canList = canListBanks()
  const canWrite = canWriteBanks()

  const [editOpen, setEditOpen] = useState(false)
  const [activateOpen, setActivateOpen] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)

  useEffect(() => {
    if (action === 'activate') setActivateOpen(true)
    if (action === 'deactivate') setDeactivateOpen(true)
    if (action === 'edit') setEditOpen(true)
  }, [action])

  const {
    data: bank,
    isLoading,
    error,
    isError,
  } = useQuery({
    queryKey: ['bank', bankId],
    queryFn: () => banksApi.getDetail(bankId),
    enabled: canList && Number.isFinite(bankId) && bankId > 0,
  })

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['bank', bankId] })
    await queryClient.invalidateQueries({ queryKey: ['banks'] })
  }

  function clearAction() {
    const next = new URLSearchParams(searchParams)
    next.delete('action')
    setSearchParams(next, { replace: true })
  }

  if (!canList) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={bankLabels.emptyNoPermissionTitle}
          description={bankLabels.emptyNoPermissionDescription}
          actionLabel="목록으로"
          onAction={() => navigate('/banks')}
        />
      </div>
    )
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
          title={bankLabels.emptyForbiddenTitle}
          description="이 은행 정보를 볼 수 없어요."
          actionLabel="목록으로"
          onAction={() => navigate('/banks')}
        />
      </div>
    )
  }

  if (!bank) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={bankLabels.emptyNotFoundTitle}
          actionLabel="목록으로"
          onAction={() => navigate('/banks')}
        />
      </div>
    )
  }

  const maintenance = formatDailyMaintenance(
    bank.dailyMaintenanceStart,
    bank.dailyMaintenanceEnd,
  )

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/banks">← 은행 목록</BackLink>
      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            <BankIcon bank={bank} size={28} />
            <span>{bank.name}</span>
            <Badge tone={bank.isActive ? 'success' : 'neutral'}>
              {bankStatusLabel(bank.isActive)}
            </Badge>
          </span>
        }
        description={`코드 ${bank.code} · 수정 ${formatDateTime(bank.updatedAt)}`}
        actions={
          canWrite ? (
            <div className="flex flex-wrap justify-end gap-2">
              {!bank.isActive ? (
                <Button
                  size="sm"
                  onClick={() =>
                    setSearchParams({ tab: 'summary', action: 'activate' })
                  }
                >
                  활성화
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
                  ...(bank.isActive
                    ? [
                        {
                          id: 'deactivate',
                          label: '비활성화',
                          onSelect: () =>
                            setSearchParams({
                              tab: 'summary',
                              action: 'deactivate',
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
          ) : null
        }
      />
      {!canWrite ? <DataNotice>{bankLabels.readOnlyNotice}</DataNotice> : null}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <MetricWidget
          label="상태"
          value={bankStatusLabel(bank.isActive)}
          icon={<Power size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="노출 순서"
          value={bank.sortOrder}
          icon={<Hash size={18} strokeWidth={1.75} />}
        />
        <MetricWidget
          label="일일 점검"
          value={maintenance}
          icon={<CalendarClock size={18} strokeWidth={1.75} />}
          onClick={() => setSearchParams({ tab: 'maintenance' })}
        />
      </div>

      <Tabs
        items={[...TABS]}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id })}
      />

      {tab === 'summary' ? (
        <BentoGrid className="mt-5">
          <BentoCell span={8}>
            <WidgetCard title="기본 정보">
              <DefinitionList
                dense
                items={[
                  { label: '은행 코드', value: bank.code },
                  { label: '이름', value: bank.name },
                  { label: '노출 순서', value: String(bank.sortOrder) },
                  {
                    label: '상태',
                    value: bankStatusLabel(bank.isActive),
                  },
                  {
                    label: '등록',
                    value: formatDateTime(bank.createdAt),
                  },
                  {
                    label: '수정',
                    value: formatDateTime(bank.updatedAt),
                  },
                ]}
              />
              <FieldHint className="mt-3">
                {bankLabels.codeImmutableHint}
              </FieldHint>
            </WidgetCard>
          </BentoCell>
          <BentoCell span={4}>
            <WidgetCard title="앱 아이콘" fill>
              <div className="flex flex-col items-start gap-3">
                <BankIcon bank={bank} size={40} />
                <DefinitionList
                  dense
                  items={[
                    {
                      label: '아이콘 파일',
                      value: bank.svgFilename ?? '—',
                    },
                    {
                      label: '식별 키',
                      value: bank.iconKey ?? '—',
                    },
                  ]}
                />
              </div>
            </WidgetCard>
          </BentoCell>
        </BentoGrid>
      ) : null}

      {tab === 'maintenance' ? (
        <div className="mt-5 space-y-4">
          <OutcomeNotice
            items={[bankLabels.maintenanceAdvisory]}
            tone="neutral"
          />
          <WidgetCard title="점검 안내">
            <DefinitionList
              dense
              items={[
                {
                  label: '일일 점검',
                  value: maintenance,
                },
                {
                  label: '정기 점검 규칙',
                  value: bank.regularMaintenanceRule ?? '—',
                },
                {
                  label: '정기 점검 시각',
                  value: formatDailyMaintenance(
                    bank.regularMaintenanceStart,
                    bank.regularMaintenanceEnd,
                  ),
                },
                {
                  label: '사용자 안내문',
                  value: bank.maintenanceNote ?? '—',
                },
              ]}
            />
          </WidgetCard>
        </div>
      ) : null}

      <EditBankDrawer
        open={editOpen}
        bank={bank}
        onClose={() => {
          setEditOpen(false)
          clearAction()
        }}
        onDone={refresh}
      />
      <ActivateBankDrawer
        open={activateOpen}
        bank={bank}
        onClose={() => {
          setActivateOpen(false)
          clearAction()
        }}
        onDone={refresh}
      />
      <DeactivateBankDrawer
        open={deactivateOpen}
        bank={bank}
        onClose={() => {
          setDeactivateOpen(false)
          clearAction()
        }}
        onDone={refresh}
      />
    </div>
  )
}
