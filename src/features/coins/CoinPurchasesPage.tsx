import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FilterBar,
  LinkCell,
  PageHeader,
  Pagination,
  Select,
  useToast,
} from '@/design-system'
import { coinsApi } from '@/shared/api/coins'
import { formatApiError } from '@/shared/api/types'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinPurchase, CoinPurchaseStatus } from '@/shared/types/coin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

const PAGE_SIZE = 20

type StatusFilter = 'ALL' | CoinPurchaseStatus

const STATUS_LABEL: Record<CoinPurchaseStatus, string> = {
  PENDING: '대기',
  COMPLETED: '완료',
  CANCELLED: '취소',
}

const STATUS_TONE: Record<
  CoinPurchaseStatus,
  'warning' | 'success' | 'neutral'
> = {
  PENDING: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
}

export function CoinPurchasesPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') ?? 'PENDING') as StatusFilter
  const userId = params.get('userId') ?? ''
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1)
  const [completing, setCompleting] = useState<CoinPurchase | null>(null)
  const [dialogError, setDialogError] = useState('')

  const query = useQuery({
    queryKey: ['coin-purchases', status, userId, page],
    queryFn: () =>
      coinsApi.listPurchases({
        status: status === 'ALL' ? undefined : status,
        userId: userId || undefined,
        page,
        size: PAGE_SIZE,
      }),
  })

  const complete = useMutation({
    mutationFn: (purchaseId: string) => coinsApi.completePurchase(purchaseId),
  })

  function update(next: Record<string, string | null>) {
    const search = new URLSearchParams(params)
    for (const [key, value] of Object.entries(next)) {
      if (!value) search.delete(key)
      else search.set(key, value)
    }
    setParams(search)
  }

  const rows = query.data?.items ?? []
  const total = query.data?.pagination.totalItems ?? 0

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="충전"
        description="입금이 확인된 충전 요청을 완료하면 판매 불가 Coin으로 지급돼요."
      />
      <FilterBar
        onReset={() => {
          setParams(new URLSearchParams({ status: 'PENDING' }))
        }}
      >
        <Select
          value={status}
          onChange={(event) =>
            update({ status: event.target.value, page: null })
          }
        >
          <option value="PENDING">대기</option>
          <option value="COMPLETED">완료</option>
          <option value="CANCELLED">취소</option>
          <option value="ALL">전체</option>
        </Select>
        {userId ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => update({ userId: null, page: null })}
          >
            사용자 필터 해제
          </Button>
        ) : null}
      </FilterBar>
      {query.isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : query.isError ? (
        <EmptyState
          title="충전 목록을 불러오지 못했어요"
          description={formatApiError(query.error)}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="충전 요청이 없어요"
          description="사용자 상세에서 충전 요청을 만들 수 있어요."
        />
      ) : (
        <>
          <DataTable<CoinPurchase>
            rows={rows}
            rowKey={(row) => row.id}
            columns={[
              {
                key: 'user',
                header: '사용자',
                render: (row) => (
                  <LinkCell to={`/users/${row.userId}?tab=coin`}>
                    <span className="font-medium">
                      {row.name || row.loginId || '사용자'}
                    </span>
                    {row.loginId ? (
                      <span className="ml-2 text-text-tertiary">
                        {row.loginId}
                      </span>
                    ) : null}
                  </LinkCell>
                ),
              },
              {
                key: 'amount',
                header: '금액',
                render: (row) => `${formatCoinAmount(row.amount)} Coin`,
              },
              {
                key: 'status',
                header: '상태',
                render: (row) => (
                  <Badge tone={STATUS_TONE[row.status]}>
                    {STATUS_LABEL[row.status]}
                  </Badge>
                ),
              },
              {
                key: 'createdAt',
                header: '요청 시각',
                render: (row) => formatDateTime(row.createdAt),
              },
              {
                key: 'completedAt',
                header: '완료 시각',
                render: (row) => formatDateTime(row.completedAt),
              },
              {
                key: 'action',
                header: '',
                render: (row) =>
                  row.status === 'PENDING' ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setDialogError('')
                        setCompleting(row)
                      }}
                    >
                      입금 확인
                    </Button>
                  ) : null,
              },
            ]}
          />
          <Pagination
            page={page}
            size={PAGE_SIZE}
            total={total}
            onPageChange={(next) => update({ page: String(next) })}
          />
        </>
      )}
      <ConfirmDialog
        open={completing !== null}
        title="충전을 완료할까요?"
        description={
          completing
            ? `${completing.name || completing.loginId}에게 ${formatCoinAmount(completing.amount)} Coin을 지급해요.`
            : ''
        }
        confirmLabel="지급"
        outcomes={[
          '판매 불가 Coin으로 지갑에 들어가요.',
          '거래내역에는 브릿 충전으로 남아요.',
        ]}
        error={dialogError}
        onClose={() => setCompleting(null)}
        onConfirm={async () => {
          if (!completing) return
          setDialogError('')
          try {
            await complete.mutateAsync(completing.id)
            await queryClient.invalidateQueries({
              queryKey: ['coin-purchases'],
            })
            await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
            await queryClient.invalidateQueries({
              queryKey: ['user', completing.userId, 'coins'],
            })
            toast.success('충전을 완료했어요.')
            setCompleting(null)
          } catch (error) {
            setDialogError(formatApiError(error))
            throw error
          }
        }}
      />
    </div>
  )
}
