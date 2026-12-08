import {
  Badge,
  DataTable,
  EmptyState,
  FilterBar,
  LinkCell,
  Pagination,
  Select,
} from '@/design-system'
import {
  partnerExchangeStatusLabel,
  partnerExchangeStatusTone,
  partnerExchangeTypeLabel,
  partnerLabels,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type {
  PartnerExchangeStatus,
  PartnerExchangeType,
} from '@/shared/types/partner'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

const PAGE_SIZE = 20

const ACTIONABLE: PartnerExchangeStatus[] = [
  'RECONCILIATION_REQUIRED',
  'ASSET_LOCKED',
  'PARTNER_PROCESSING',
]

export function PartnerExchangesTab({ partnerId }: { partnerId: string }) {
  const [page, setPage] = useState(1)
  const [exchangeType, setExchangeType] = useState<PartnerExchangeType | 'ALL'>(
    'ALL',
  )
  const [status, setStatus] = useState<PartnerExchangeStatus | 'ALL'>('ALL')

  const { data, isLoading } = useQuery({
    queryKey: ['partner', partnerId, 'exchanges', page, exchangeType, status],
    queryFn: () =>
      partnersApi.listExchanges(partnerId, {
        page,
        size: PAGE_SIZE,
        exchangeType,
        status,
      }),
  })

  const rows = data?.items ?? []
  const total = data?.pagination.totalItems ?? 0

  return (
    <div className="mt-5 space-y-4">
      <FilterBar
        onReset={() => {
          setExchangeType('ALL')
          setStatus('ALL')
          setPage(1)
        }}
      >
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
          aria-label={partnerLabels.exchangeFilterStatus}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as PartnerExchangeStatus | 'ALL')
            setPage(1)
          }}
        >
          <option value="ALL">상태 전체</option>
          <option value="RECONCILIATION_REQUIRED">
            {partnerExchangeStatusLabel('RECONCILIATION_REQUIRED')}
          </option>
          <option value="ASSET_LOCKED">
            {partnerExchangeStatusLabel('ASSET_LOCKED')}
          </option>
          <option value="PARTNER_PROCESSING">
            {partnerExchangeStatusLabel('PARTNER_PROCESSING')}
          </option>
          <option value="COMPLETED">
            {partnerExchangeStatusLabel('COMPLETED')}
          </option>
          <option value="FAILED_CONFIRMED">
            {partnerExchangeStatusLabel('FAILED_CONFIRMED')}
          </option>
          <option value="REQUESTED">
            {partnerExchangeStatusLabel('REQUESTED')}
          </option>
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
                title={partnerLabels.exchangeEmptyTitle}
                description={partnerLabels.exchangeEmptyDescription}
              />
            }
            columns={[
              {
                key: 'number',
                header: partnerLabels.exchangeColNumber,
                render: (row) => row.exchangeNumber,
              },
              {
                key: 'type',
                header: partnerLabels.exchangeColType,
                render: (row) => partnerExchangeTypeLabel(row.exchangeType),
              },
              {
                key: 'amount',
                header: partnerLabels.exchangeColAmount,
                align: 'right',
                render: (row) => formatCoinAmount(row.amount),
              },
              {
                key: 'status',
                header: partnerLabels.exchangeColStatus,
                render: (row) => (
                  <Badge tone={partnerExchangeStatusTone(row.status)}>
                    {partnerExchangeStatusLabel(row.status)}
                  </Badge>
                ),
              },
              {
                key: 'requested',
                header: partnerLabels.exchangeColRequested,
                render: (row) => formatDateTime(row.requestedAt),
              },
              {
                key: 'actions',
                header: partnerLabels.exchangeColActions,
                render: (row) =>
                  ACTIONABLE.includes(row.status) ? (
                    <LinkCell
                      to={`/partners/${partnerId}/exchanges/${row.id}/recon`}
                    >
                      {partnerLabels.exchangeReconCta}
                    </LinkCell>
                  ) : (
                    '—'
                  ),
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
