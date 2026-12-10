import {
  Badge,
  DataNotice,
  DataTable,
  DateRangeFilter,
  EmptyState,
  FilterBar,
  LinkCell,
  Pagination,
  Select,
} from '@/design-system'
import {
  formatFeeAccrualRate,
  partnerExchangeTypeLabel,
  partnerFeeAccrualStatusLabel,
  partnerFeeAccrualStatusTone,
  partnerLabels,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import type { DateRange } from '@/shared/lib/dateRange'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type {
  PartnerExchangeType,
  PartnerFeeAccrualStatus,
} from '@/shared/types/partner'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

const PAGE_SIZE = 20

const STATUSES: PartnerFeeAccrualStatus[] = ['ACCRUED', 'SETTLED', 'VOID']

const EMPTY_RANGE: DateRange = { from: '', to: '' }

/**
 * 날짜(현지) → API `from` 이상 · `to` 미만.
 * 끝 날짜는 그다음 날 0시를 넘겨 그날 하루를 포함한다.
 */
function rangeToAccrualQuery(range: DateRange): { from?: string; to?: string } {
  const to = range.to ? new Date(`${range.to}T00:00:00`) : null
  to?.setDate(to.getDate() + 1)
  return {
    from: range.from
      ? new Date(`${range.from}T00:00:00`).toISOString()
      : undefined,
    to: to?.toISOString(),
  }
}

type Props = {
  partnerId: string
  /** KPI 「미정산 수수료」에서 들어오면 ACCRUED */
  initialStatus?: PartnerFeeAccrualStatus
}

/** AD-7 A — 수수료 발생 내역 (읽기 전용) */
export function PartnerFeeAccrualsTab({ partnerId, initialStatus }: Props) {
  const [page, setPage] = useState(1)
  const [exchangeType, setExchangeType] = useState<PartnerExchangeType | 'ALL'>(
    'ALL',
  )
  const [status, setStatus] = useState<PartnerFeeAccrualStatus | 'ALL'>(
    initialStatus ?? 'ALL',
  )
  const [range, setRange] = useState<DateRange>(EMPTY_RANGE)

  const { data, isLoading } = useQuery({
    queryKey: [
      'partner',
      partnerId,
      'fee-accruals',
      page,
      exchangeType,
      status,
      range.from,
      range.to,
    ],
    queryFn: () =>
      partnersApi.listFeeAccruals(partnerId, {
        page,
        size: PAGE_SIZE,
        exchangeType,
        status,
        ...rangeToAccrualQuery(range),
      }),
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  return (
    <div className="mt-5 space-y-4">
      <DataNotice>{partnerLabels.accrualReadOnlyNotice}</DataNotice>
      <FilterBar
        onReset={() => {
          setExchangeType('ALL')
          setStatus('ALL')
          setRange(EMPTY_RANGE)
          setPage(1)
        }}
      >
        <DateRangeFilter
          label="발생일"
          value={range}
          onChange={(next) => {
            setRange(next)
            setPage(1)
          }}
          className="w-full"
        />
        <Select
          aria-label={partnerLabels.exchangeFilterType}
          value={exchangeType}
          onChange={(e) => {
            setExchangeType(e.target.value as PartnerExchangeType | 'ALL')
            setPage(1)
          }}
        >
          <option value="ALL">{partnerExchangeTypeLabel('ALL')}</option>
          <option value="CHARGE">{partnerExchangeTypeLabel('CHARGE')}</option>
          <option value="REDEEM">{partnerExchangeTypeLabel('REDEEM')}</option>
        </Select>
        <Select
          aria-label={partnerLabels.accrualFilterStatus}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as PartnerFeeAccrualStatus | 'ALL')
            setPage(1)
          }}
        >
          <option value="ALL">{partnerFeeAccrualStatusLabel('ALL')}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {partnerFeeAccrualStatusLabel(value)}
            </option>
          ))}
        </Select>
      </FilterBar>

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <>
          <DataTable
            rows={rows}
            rowKey={(row) => row.id}
            empty={
              <EmptyState
                title={partnerLabels.accrualEmptyTitle}
                description={partnerLabels.accrualEmptyDescription}
              />
            }
            columns={[
              {
                key: 'accruedAt',
                header: partnerLabels.accrualColAccruedAt,
                render: (row) => formatDateTime(row.accruedAt),
              },
              {
                key: 'number',
                header: partnerLabels.exchangeColNumber,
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
                header: partnerLabels.exchangeColType,
                render: (row) => partnerExchangeTypeLabel(row.exchangeType),
              },
              {
                key: 'gross',
                header: partnerLabels.accrualColGross,
                align: 'right',
                render: (row) => formatCoinAmount(row.grossAmount),
              },
              {
                key: 'rate',
                header: partnerLabels.accrualColRate,
                align: 'right',
                render: (row) =>
                  formatFeeAccrualRate(row.feeRateBps, row.fixedFeeAmount),
              },
              {
                key: 'fee',
                header: partnerLabels.accrualColFee,
                align: 'right',
                render: (row) => formatCoinAmount(row.totalFeeAmount),
              },
              {
                key: 'status',
                header: partnerLabels.exchangeColStatus,
                render: (row) => (
                  <Badge tone={partnerFeeAccrualStatusTone(row.status)}>
                    {partnerFeeAccrualStatusLabel(row.status)}
                  </Badge>
                ),
              },
              {
                key: 'statement',
                header: partnerLabels.accrualColStatement,
                render: (row) =>
                  row.statementId ? (
                    <LinkCell
                      to={`/partners/${partnerId}/settlements/${row.statementId}`}
                    >
                      {row.statementNumber ?? '—'}
                    </LinkCell>
                  ) : (
                    '—'
                  ),
              },
              {
                key: 'settledAt',
                header: partnerLabels.accrualColSettledAt,
                render: (row) =>
                  row.settledAt ? formatDateTime(row.settledAt) : '—',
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
    </div>
  )
}
