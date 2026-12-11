import {
  Badge,
  Button,
  DataTable,
  DefinitionList,
  EmptyState,
  FilterBar,
  LinkCell,
  OutcomeNotice,
  Pagination,
  Section,
  Select,
} from '@/design-system'
import { formatCount, formatWon } from '@/features/dashboard/lib/format'
import { ChangeSettlementPolicyDrawer } from '@/features/partners/drawers/ChangeSettlementPolicyDrawer'
import { CreateSettlementStatementDrawer } from '@/features/partners/drawers/CreateSettlementStatementDrawer'
import { RecordSettlementDepositDrawer } from '@/features/partners/drawers/RecordSettlementDepositDrawer'
import { SettlementDepositDrawer } from '@/features/partners/drawers/SettlementDepositDrawer'
import {
  SETTLEMENT_STATEMENT_STATUSES,
  describeSettlementPolicy,
  formatSettlementPeriod,
  settlementDepositMethodLabel,
  settlementDepositStatusLabel,
  settlementDepositStatusTone,
  isDueDateDeferred,
  settlementGenerationTypeLabel,
  settlementPolicySourceLabel,
  settlementStatementStatusLabel,
  settlementStatementStatusTone,
} from '@/features/partners/lib/settlementCopy'
import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { formatDateTime } from '@/shared/lib/utils'
import type { PartnerSettlementStatementStatus } from '@/shared/types/partnerSettlement'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

const PAGE_SIZE = 20

/**
 * AD-7 B — 업체 정산: 정산 정책 · 정산서 · 입금.
 * 수수료는 기간마다 정산서로 묶이고, 입금을 정산서에 배분해야 정산 완료가 된다.
 */
export function PartnerSettlementTab({
  partnerId,
  canChangePolicy,
}: {
  partnerId: string
  /**
   * 종료 업체는 정책만 못 바꾼다. 남은 미납은 받아야 하니
   * 정산서 만들기·입금 등록·배분은 그대로 연다 (서버 스케줄러도 종료 업체를 계속 정산한다).
   */
  canChangePolicy: boolean
}) {
  const [policyOpen, setPolicyOpen] = useState(false)
  const [createStatementOpen, setCreateStatementOpen] = useState(false)
  const [recordDepositOpen, setRecordDepositOpen] = useState(false)
  const [depositId, setDepositId] = useState<string | null>(null)
  const [statementPage, setStatementPage] = useState(1)
  const [statementStatus, setStatementStatus] = useState<
    PartnerSettlementStatementStatus | 'ALL'
  >('ALL')
  const [depositPage, setDepositPage] = useState(1)

  const policyQuery = useQuery({
    queryKey: [...partnerSettlementQueryKey(partnerId), 'policy'],
    queryFn: () => partnerSettlementsApi.getPolicy(partnerId),
  })
  const statementsQuery = useQuery({
    queryKey: [
      ...partnerSettlementQueryKey(partnerId),
      'statements',
      statementPage,
      statementStatus,
    ],
    queryFn: () =>
      partnerSettlementsApi.listStatements(partnerId, {
        page: statementPage,
        size: PAGE_SIZE,
        status: statementStatus,
      }),
  })
  const depositsQuery = useQuery({
    queryKey: [...partnerSettlementQueryKey(partnerId), 'deposits', depositPage],
    queryFn: () =>
      partnerSettlementsApi.listDeposits(partnerId, {
        page: depositPage,
        size: PAGE_SIZE,
      }),
  })

  const policy = policyQuery.data

  return (
    <div className="mt-5 space-y-6">
      <Section
        title="정산 정책"
        description="수수료를 어떤 기간으로 묶어 정산서를 만들지 정해요. 수수료율은 「수수료 정책」 탭에서 정해요."
        actions={
          canChangePolicy && policy ? (
            <Button size="sm" variant="secondary" onClick={() => setPolicyOpen(true)}>
              정책 변경
            </Button>
          ) : null
        }
      >
        {!policy ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (
          <div className="space-y-3">
            {policy.requiresReview ? (
              <OutcomeNotice
                tone="warning"
                title="정산 정책 확인이 필요해요"
                items={[
                  policy.reviewNote ??
                    '충전·환전 수수료 정책의 정산 값이 서로 달랐어요.',
                  '가장 최근 정책 값으로 옮겨 뒀어요. 맞는지 확인하고 「정책 변경」으로 확정해 주세요.',
                ]}
              />
            ) : null}
            <DefinitionList
              columns={2}
              items={[
                { label: '주기', value: describeSettlementPolicy(policy) },
                {
                  label: '입금 기한',
                  value: `기간 끝 + ${policy.paymentDueDays}일`,
                },
                { label: '출처', value: settlementPolicySourceLabel(policy.source) },
                { label: '적용 시작', value: formatDateTime(policy.createdAt) },
              ]}
            />
          </div>
        )}
      </Section>

      <Section
        title="정산서"
        description="당기는 이번 기간에 발생한 수수료, 이월은 그 전에 발생했지만 아직 정산서에 없던 수수료예요."
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setCreateStatementOpen(true)}
          >
            정산서 만들기
          </Button>
        }
      >
        <div className="space-y-3">
          <FilterBar
            onReset={() => {
              setStatementStatus('ALL')
              setStatementPage(1)
            }}
          >
            <Select
              aria-label="정산서 상태"
              value={statementStatus}
              onChange={(e) => {
                setStatementStatus(
                  e.target.value as PartnerSettlementStatementStatus | 'ALL',
                )
                setStatementPage(1)
              }}
            >
              <option value="ALL">{settlementStatementStatusLabel('ALL')}</option>
              {SETTLEMENT_STATEMENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {settlementStatementStatusLabel(value)}
                </option>
              ))}
            </Select>
          </FilterBar>
          {statementsQuery.isLoading ? (
            <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
          ) : (
            <>
              <DataTable
                rows={statementsQuery.data?.items ?? []}
                rowKey={(row) => row.id}
                empty={
                  <EmptyState
                    title="정산서가 없어요"
                    description="기간이 닫히면 정책에 따라 자동으로 만들어져요."
                  />
                }
                columns={[
                  {
                    key: 'number',
                    header: '번호',
                    render: (row) => (
                      <LinkCell to={`/partners/${partnerId}/settlements/${row.id}`}>
                        {row.statementNumber}
                      </LinkCell>
                    ),
                  },
                  {
                    key: 'period',
                    header: '기간',
                    render: (row) => (
                      <span>
                        {formatSettlementPeriod(row.periodStart, row.periodEnd)}
                        <span className="ml-1 text-xs text-text-secondary">
                          {settlementGenerationTypeLabel(row.generationType)}
                        </span>
                      </span>
                    ),
                  },
                  {
                    key: 'current',
                    header: '당기',
                    align: 'right',
                    hideWhenNarrow: true,
                    render: (row) =>
                      `${formatWon(row.currentAmount)} · ${formatCount(row.currentCount)}`,
                  },
                  {
                    key: 'carried',
                    header: '이월',
                    align: 'right',
                    hideWhenNarrow: true,
                    render: (row) =>
                      row.carriedCount > 0
                        ? `${formatWon(row.carriedAmount)} · ${formatCount(row.carriedCount)}`
                        : '—',
                  },
                  {
                    key: 'total',
                    header: '합계',
                    align: 'right',
                    render: (row) => formatWon(row.totalAmount),
                  },
                  {
                    key: 'paid',
                    header: '입금',
                    align: 'right',
                    render: (row) => formatWon(row.paidAmount),
                  },
                  {
                    key: 'outstanding',
                    header: '남은 금액',
                    align: 'right',
                    render: (row) => formatWon(row.outstandingAmount),
                  },
                  {
                    key: 'status',
                    header: '상태',
                    render: (row) => (
                      <span className="flex flex-wrap gap-1">
                        <Badge tone={settlementStatementStatusTone(row.status)}>
                          {settlementStatementStatusLabel(row.status)}
                        </Badge>
                        {row.isOverdue ? <Badge tone="danger">기한 지남</Badge> : null}
                      </span>
                    ),
                  },
                  {
                    key: 'due',
                    header: '입금 기한',
                    render: (row) =>
                      isDueDateDeferred(row) ? (
                        <span title={`원래 기한 ${formatDateTime(row.originalDueAt)}`}>
                          {formatDateTime(row.dueAt)} · 미뤄짐
                        </span>
                      ) : (
                        formatDateTime(row.dueAt)
                      ),
                  },
                ]}
              />
              <Pagination
                page={statementPage}
                size={PAGE_SIZE}
                total={statementsQuery.data?.pagination.totalItems ?? 0}
                onPageChange={setStatementPage}
              />
            </>
          )}
        </div>
      </Section>

      <Section
        title="입금"
        description="BRIT 법인 계좌·지갑으로 들어온 입금이에요. 미배분은 아직 정산서에 넣지 않은 금액(초과 입금 포함)이에요."
        actions={
          <Button size="sm" onClick={() => setRecordDepositOpen(true)}>
            입금 등록
          </Button>
        }
      >
        {depositsQuery.isLoading ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (
          <div className="space-y-3">
            <DataTable
              rows={depositsQuery.data?.items ?? []}
              rowKey={(row) => row.id}
              onRowClick={(row) => setDepositId(row.id)}
              selectedKey={depositId}
              empty={<EmptyState title="등록한 입금이 없어요" />}
              columns={[
                {
                  key: 'number',
                  header: '번호',
                  render: (row) => row.depositNumber,
                },
                {
                  key: 'at',
                  header: '입금 시각',
                  render: (row) => formatDateTime(row.depositedAt),
                },
                {
                  key: 'method',
                  header: '수단',
                  render: (row) => settlementDepositMethodLabel(row.method),
                },
                {
                  key: 'krw',
                  header: '원화 인정액',
                  align: 'right',
                  render: (row) => formatWon(row.krwAmount),
                },
                {
                  key: 'allocated',
                  header: '배분',
                  align: 'right',
                  render: (row) => formatWon(row.allocatedKrwAmount),
                },
                {
                  key: 'unallocated',
                  header: '미배분',
                  align: 'right',
                  render: (row) => formatWon(row.unallocatedKrwAmount),
                },
                {
                  key: 'refunded',
                  header: '반환',
                  align: 'right',
                  hideWhenNarrow: true,
                  render: (row) =>
                    row.refundedKrwAmount === '0' ? '—' : formatWon(row.refundedKrwAmount),
                },
                {
                  key: 'status',
                  header: '상태',
                  render: (row) => (
                    <Badge tone={settlementDepositStatusTone(row.status)}>
                      {settlementDepositStatusLabel(row.status)}
                    </Badge>
                  ),
                },
              ]}
            />
            <Pagination
              page={depositPage}
              size={PAGE_SIZE}
              total={depositsQuery.data?.pagination.totalItems ?? 0}
              onPageChange={setDepositPage}
            />
          </div>
        )}
      </Section>

      <ChangeSettlementPolicyDrawer
        open={policyOpen}
        partnerId={partnerId}
        current={policy}
        onClose={() => setPolicyOpen(false)}
      />
      <CreateSettlementStatementDrawer
        open={createStatementOpen}
        partnerId={partnerId}
        onClose={() => setCreateStatementOpen(false)}
      />
      <RecordSettlementDepositDrawer
        open={recordDepositOpen}
        partnerId={partnerId}
        onClose={() => setRecordDepositOpen(false)}
        onRecorded={setDepositId}
      />
      <SettlementDepositDrawer
        partnerId={partnerId}
        depositId={depositId}
        onClose={() => setDepositId(null)}
      />
    </div>
  )
}
