import {
  Badge,
  DataTable,
  SegmentedControl,
  WidgetCard,
  type DataTableColumn,
} from '@/design-system'
import { ScrollX } from '@/features/dashboard/components/ScrollX'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  dashboardLabels,
  formatPercentBps,
  RANKING_SORT_OPTIONS,
} from '@/features/dashboard/lib/dashboardCopy'
import { formatWon } from '@/features/dashboard/lib/format'
import { usePartnerRanking } from '@/features/dashboard/lib/partnerQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import { RateCell } from '@/features/partners/components/RateCell'
import {
  formatFeeRateBps,
  partnerStatusLabel,
} from '@/features/partners/lib/partnersCopy'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatCompactNumber } from '@/shared/lib/utils'
import type {
  CountAmount,
  PartnerRankingFigures,
  PartnerRankingItem,
  PartnerRankingSort,
} from '@/shared/types/dashboard'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

const TOTAL_KEY = '__total'

/** 업체 행 + 맨 아래 합계 행 (합계는 업체 칸이 비어 있다) */
type Row =
  | ({ kind: 'partner' } & PartnerRankingItem)
  | ({ kind: 'total' } & PartnerRankingFigures)

function countAmount(value: CountAmount) {
  return (
    <span className="whitespace-nowrap">
      {value.count.toLocaleString('ko-KR')}
      <span className="text-text-tertiary"> · {formatCompactNumber(Number(value.amount))}</span>
    </span>
  )
}

/** 숫자 칸 — 한 줄로, 합계 행은 굵게 */
function strong(row: Row, text: ReactNode) {
  return (
    <span className={row.kind === 'total' ? 'whitespace-nowrap font-semibold' : 'whitespace-nowrap'}>
      {text}
    </span>
  )
}

const COLUMNS: DataTableColumn<Row>[] = [
  {
    key: 'partner',
    header: '업체',
    render: (row) =>
      row.kind === 'total' ? (
        <strong className="font-semibold">합계</strong>
      ) : (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          {row.partnerName}
          {row.partnerStatus !== 'ACTIVE' ? (
            <Badge>{partnerStatusLabel(row.partnerStatus)}</Badge>
          ) : null}
        </span>
      ),
  },
  {
    key: 'chargeRate',
    header: '충전 요율',
    render: (row) => (row.kind === 'total' ? null : <RateCell rate={row.rates.CHARGE} />),
  },
  {
    key: 'redeemRate',
    header: '환전 요율',
    render: (row) => (row.kind === 'total' ? null : <RateCell rate={row.rates.REDEEM} />),
  },
  {
    key: 'charge',
    header: '충전 건 · 원금',
    align: 'right',
    render: (row) => strong(row, countAmount(row.charge)),
  },
  {
    key: 'redeem',
    header: '환전 건 · 원금',
    align: 'right',
    render: (row) => strong(row, countAmount(row.redeem)),
  },
  {
    key: 'fee',
    header: '수수료',
    align: 'right',
    render: (row) => strong(row, formatWon(row.fee)),
  },
  {
    key: 'effective',
    header: '실효',
    align: 'right',
    render: (row) => strong(row, formatFeeRateBps(row.effectiveRateBps)),
  },
  {
    key: 'discount',
    header: '할인',
    align: 'right',
    hideWhenNarrow: true,
    render: (row) => strong(row, formatWon(row.promotionDiscount)),
  },
  {
    key: 'share',
    header: '비중',
    align: 'right',
    hideWhenNarrow: true,
    render: (row) => (row.kind === 'total' ? null : strong(row, formatPercentBps(row.feeShareBps))),
  },
  {
    key: 'completion',
    header: '완료율',
    align: 'right',
    render: (row) => (
      <span title={`실패 ${row.failedCount.toLocaleString('ko-KR')}건`}>
        {strong(row, formatPercentBps(row.completionRateBps))}
      </span>
    ),
  },
  {
    key: 'recon',
    header: '결과 확인',
    align: 'right',
    render: (row) =>
      row.reconciliationRequired.count > 0 ? (
        <span className="whitespace-nowrap font-semibold text-warning-strong" title={formatWon(row.reconciliationRequired.amount)}>
          {row.reconciliationRequired.count.toLocaleString('ko-KR')}건
        </span>
      ) : (
        <span className="text-text-tertiary">0</span>
      ),
  },
  {
    key: 'credit',
    header: '한도 사용',
    align: 'right',
    hideWhenNarrow: true,
    render: (row) =>
      row.kind === 'total' ? null : (
        <span
          className={
            row.creditUsageBps != null && row.creditUsageBps >= 8000
              ? 'whitespace-nowrap font-semibold text-warning-strong'
              : 'whitespace-nowrap'
          }
        >
          {row.creditUsageBps == null ? '한도 없음' : formatPercentBps(row.creditUsageBps)}
        </span>
      ),
  },
]

/** ⑥ 업체별 — 정렬은 주소(`?sort=`)에 둔다, 행을 누르면 업체 상세 */
export function PartnerRankingSection() {
  const period = useDashboardPeriodContext()
  const list = useListParams({ sort: 'FEE' })
  const sort = list.values.sort as PartnerRankingSort
  const ranking = usePartnerRanking(period.params, sort)
  const navigate = useNavigate()

  return (
    <WidgetCard
      title="업체별"
      description="요율은 지금 적용 중인 값 · [~날짜]는 기간 한정 정책이 끝나는 날"
      action={
        <SegmentedControl
          aria-label="정렬"
          value={sort}
          onChange={(value) => list.set({ sort: value }, { keepPage: true })}
          options={RANKING_SORT_OPTIONS}
        />
      }
    >
      <SectionState query={ranking} skeletonHeight={240}>
        {(data) => {
          const rows: Row[] = [
            ...data.items.map((item) => ({ kind: 'partner' as const, ...item })),
            ...(data.items.length ? [{ kind: 'total' as const, ...data.total }] : []),
          ]
          return (
            <ScrollX minWidth="68rem">
              <DataTable
                rows={rows}
                rowKey={(row) => (row.kind === 'total' ? TOTAL_KEY : row.partnerId)}
                onRowClick={(row) => {
                  if (row.kind === 'partner') navigate(`/partners/${row.partnerId}`)
                }}
                empty={
                  <p className="py-6 text-center text-sm text-text-tertiary">
                    {dashboardLabels.noData}
                  </p>
                }
                columns={COLUMNS}
              />
            </ScrollX>
          )
        }}
      </SectionState>
    </WidgetCard>
  )
}
