import {
  ActionMenu,
  AdminActionDrawer,
  BackLink,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DefinitionList,
  EmptyState,
  FormField,
  FormStack,
  LinkCell,
  MetricWidget,
  OutcomeNotice,
  PageHeader,
  Section,
  Select,
  Textarea,
  useToast,
} from '@/design-system'
import { SettlementEventList } from '@/features/partners/components/SettlementEventList'
import { partnerExchangeTypeLabel } from '@/features/partners/lib/partnersCopy'
import {
  SETTLEMENT_VOID_REASONS,
  describeSettlementPolicy,
  formatSettlementPeriod,
  settlementAllocationStatusLabel,
  isDueDateDeferred,
  settlementGenerationTypeLabel,
  settlementStatementStatusLabel,
  settlementStatementStatusTone,
  settlementVoidReasonLabel,
} from '@/features/partners/lib/settlementCopy'
import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { formatApiError } from '@/shared/api/types'
import { isSysAdmin } from '@/shared/auth/session'
import { formatCount, formatDateTime, formatWon } from '@/shared/lib/utils'
import type {
  PartnerSettlementPolicy,
  PartnerSettlementVoidReason,
} from '@/shared/types/partnerSettlement'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'

/** 정산서 상세 — 항목(당기/이월) · 배분 · 이력. 무효 처리는 SYS_ADMIN만 */
export function PartnerSettlementStatementPage() {
  const { partnerId = '', statementId = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const canVoid = isSysAdmin()
  const [voidOpen, setVoidOpen] = useState(false)
  const [reasonCode, setReasonCode] =
    useState<PartnerSettlementVoidReason>('DUPLICATE')
  const [reason, setReason] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  const statementQuery = useQuery({
    queryKey: [...partnerSettlementQueryKey(partnerId), 'statement', statementId],
    queryFn: () => partnerSettlementsApi.getStatement(partnerId, statementId),
    enabled: Boolean(partnerId && statementId),
  })

  const voidMutation = useMutation({
    mutationFn: () =>
      partnerSettlementsApi.voidStatement(partnerId, statementId, {
        reasonCode,
        reason: reason.trim(),
      }),
  })

  const back = (
    <BackLink to={`/partners/${partnerId}?tab=settlement`}>← 업체 정산</BackLink>
  )
  const statement = statementQuery.data
  if (!statement) {
    return (
      <div className="p-[var(--space-page)]">
        {back}
        <p className="mt-4 text-sm text-text-secondary">
          {statementQuery.isError
            ? formatApiError(statementQuery.error)
            : '불러오는 중이에요…'}
        </p>
      </div>
    )
  }

  const activeAllocations = statement.allocations.filter(
    (a) => a.status === 'ACTIVE',
  )
  const reasonOk = reason.trim().length >= 5
  const snapshot = statement.policySnapshot as Partial<PartnerSettlementPolicy>

  return (
    <div className="p-[var(--space-page)]">
      {back}
      <PageHeader
        title={`정산서 ${statement.statementNumber}`}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge tone={settlementStatementStatusTone(statement.status)}>
              {settlementStatementStatusLabel(statement.status)}
            </Badge>
            {statement.isOverdue ? <Badge tone="danger">기한 지남</Badge> : null}
            <span>
              {formatSettlementPeriod(statement.periodStart, statement.periodEnd)} ·{' '}
              {settlementGenerationTypeLabel(statement.generationType)} 생성
            </span>
          </span>
        }
        actions={
          canVoid && statement.status !== 'VOID' ? (
            <ActionMenu
              items={[
                {
                  id: 'void',
                  label: '무효 처리',
                  tone: 'danger',
                  onSelect: () => {
                    setReasonCode('DUPLICATE')
                    setReason('')
                    setError('')
                    setVoidOpen(true)
                  },
                },
              ]}
            >
              <Button variant="secondary" size="sm">
                관리 작업 ▾
              </Button>
            </ActionMenu>
          ) : null
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricWidget
          label="당기"
          value={formatWon(statement.currentAmount)}
          hint={formatCount(statement.currentCount)}
        />
        <MetricWidget
          label="이월"
          value={formatWon(statement.carriedAmount)}
          hint={formatCount(statement.carriedCount)}
        />
        <MetricWidget
          label="입금"
          value={formatWon(statement.paidAmount)}
          hint={`합계 ${formatWon(statement.totalAmount)}`}
        />
        <MetricWidget
          label="남은 금액"
          value={formatWon(statement.outstandingAmount)}
          hint={`기한 ${formatDateTime(statement.dueAt)}`}
        />
      </div>

      {statement.status === 'VOID' ? (
        <OutcomeNotice
          tone="warning"
          className="mb-5"
          title="무효 처리된 정산서예요"
          items={[
            `${formatDateTime(statement.voidedAt)} · ${
              statement.voidReasonCode
                ? settlementVoidReasonLabel(statement.voidReasonCode)
                : ''
            } · ${statement.voidReason ?? ''}`,
            '묶여 있던 수수료는 풀려서 다음 정산서에 이월돼요.',
          ]}
        />
      ) : null}

      <div className="space-y-6">
        <Section title="만들 때의 정산 정책">
          <DefinitionList
            columns={2}
            items={[
              {
                label: '주기',
                value: snapshot.cycle
                  ? describeSettlementPolicy({
                      cycle: snapshot.cycle,
                      weekday: snapshot.weekday ?? null,
                      monthDay: snapshot.monthDay ?? null,
                      intervalDays: snapshot.intervalDays ?? null,
                      anchorDate: snapshot.anchorDate ?? null,
                      cutoffHour: snapshot.cutoffHour ?? 0,
                      paymentDueDays: snapshot.paymentDueDays ?? 0,
                    })
                  : '—',
              },
              {
                label: '입금 기한',
                value: isDueDateDeferred(statement)
                  ? `${formatDateTime(statement.dueAt)} · 늦게 발행해 기한을 미뤘어요 (원래 기한 ${formatDateTime(statement.originalDueAt)})`
                  : `기간 끝 + ${snapshot.paymentDueDays ?? '?'}일 (${formatDateTime(statement.dueAt)})`,
              },
            ]}
          />
        </Section>

        <Section
          title="수수료 항목"
          description="이월은 기간 시작 전에 발생했지만 아직 정산서에 없던 수수료예요. 발생 시각은 처음 발생한 시각 그대로예요."
        >
          <DataTable
            rows={statement.items}
            rowKey={(row) => row.id}
            empty={<EmptyState title="항목이 없어요" />}
            columns={[
              {
                key: 'accruedAt',
                header: '발생',
                render: (row) => formatDateTime(row.accruedAt),
              },
              {
                key: 'exchange',
                header: '전환',
                render: (row) => (
                  <LinkCell
                    to={`/partners/${partnerId}/exchanges/${row.partnerExchangeId}/recon`}
                  >
                    {row.exchangeNumber ?? '—'}
                  </LinkCell>
                ),
              },
              {
                key: 'type',
                header: '종류',
                render: (row) => partnerExchangeTypeLabel(row.exchangeType),
              },
              {
                key: 'kind',
                header: '구분',
                render: (row) => (
                  <Badge tone={row.isCarriedOver ? 'warning' : 'neutral'}>
                    {row.isCarriedOver ? '이월' : '당기'}
                  </Badge>
                ),
              },
              {
                key: 'fee',
                header: '수수료',
                align: 'right',
                render: (row) => formatWon(row.feeAmount),
              },
              {
                key: 'released',
                header: '풀림',
                render: (row) =>
                  row.releasedAt ? formatDateTime(row.releasedAt) : '—',
              },
            ]}
          />
        </Section>

        <Section title="입금 배분">
          <DataTable
            rows={statement.allocations}
            rowKey={(row) => row.id}
            empty={
              <EmptyState
                title="배분된 입금이 없어요"
                description="업체 정산 탭의 입금에서 이 정산서로 배분해요."
              />
            }
            columns={[
              {
                key: 'deposit',
                header: '입금',
                render: (row) => row.depositNumber ?? '—',
              },
              {
                key: 'amount',
                header: '금액',
                align: 'right',
                render: (row) => formatWon(row.krwAmount),
              },
              {
                key: 'status',
                header: '상태',
                render: (row) => (
                  <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>
                    {settlementAllocationStatusLabel(row.status)}
                  </Badge>
                ),
              },
              {
                key: 'at',
                header: '시각',
                render: (row) => formatDateTime(row.createdAt),
              },
              {
                key: 'cancel',
                header: '취소 사유',
                render: (row) => row.cancelReason ?? '—',
              },
            ]}
          />
        </Section>

        <Section title="이력">
          <SettlementEventList events={statement.events} />
        </Section>
      </div>

      <AdminActionDrawer
        open={voidOpen}
        title="정산서 무효 처리"
        description="잘못 만든 정산서를 무효로 바꿔요. 정산서는 지워지지 않아요."
        onClose={() => setVoidOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setVoidOpen(false)}>
              취소
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={!reasonOk || activeAllocations.length > 0}
              onClick={() => setConfirmOpen(true)}
            >
              계속
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {activeAllocations.length > 0 ? (
            <OutcomeNotice
              tone="danger"
              title="배분된 입금이 있어요"
              items={[
                `유효한 배분 ${activeAllocations.length}건을 먼저 취소해야 무효로 바꿀 수 있어요.`,
                '업체 정산 탭 → 입금 상세에서 「배분 취소」를 해 주세요.',
              ]}
            />
          ) : null}
          <FormField label="무효 사유">
            <Select
              value={reasonCode}
              onChange={(e) =>
                setReasonCode(e.target.value as PartnerSettlementVoidReason)
              }
            >
              {SETTLEMENT_VOID_REASONS.map((value) => (
                <option key={value} value={value}>
                  {settlementVoidReasonLabel(value)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="상세 사유"
            hint="감사 로그와 정산 이력에 남아요."
            error={
              reason.length > 0 && !reasonOk
                ? '사유는 5자 이상 입력해 주세요.'
                : undefined
            }
          >
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </FormField>
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        danger
        title="정산서를 무효로 바꿀까요?"
        description={`${statement.statementNumber} · ${settlementVoidReasonLabel(reasonCode)}`}
        outcomes={[
          `수수료 ${formatCount(statement.items.filter((i) => !i.releasedAt).length)}이 풀려서 다음 기간 정산서에 이월돼요.`,
          '이 기간은 자동으로 다시 만들지 않아요. 같은 기간으로 다시 묶으려면 「정산서 만들기」에서 이 기간 끝을 넣어 주세요.',
          '정산서와 항목 기록은 지워지지 않고 「무효」로 남아요. 무효는 되돌릴 수 없어요.',
        ]}
        confirmLabel="무효 처리"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            await voidMutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: partnerSettlementQueryKey(partnerId),
            })
            await queryClient.invalidateQueries({
              queryKey: ['partner-dashboard', partnerId],
            })
            setConfirmOpen(false)
            setVoidOpen(false)
            toast.success('정산서를 무효로 바꿨어요.')
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </div>
  )
}
