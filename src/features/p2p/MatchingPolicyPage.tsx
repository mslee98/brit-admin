import {
  Badge,
  Button,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  Section,
  Surface,
  TableSkeleton,
} from '@/design-system'
import { CreateMatchingPolicyDrawer } from '@/features/p2p/drawers/CreateMatchingPolicyDrawer'
import { POLICY_VALUE_FIELDS } from '@/features/p2p/lib/matchingPolicyDisplay'
import {
  formatSeconds,
  formatSplitRatio,
  matchingPolicyLabels,
} from '@/features/p2p/lib/p2pCopy'
import { MatchingPolicySidePanel } from '@/features/p2p/panels/MatchingPolicySidePanel'
import { matchingPoliciesApi } from '@/shared/api/matching-policies'
import { ApiError } from '@/shared/api/types'
import {
  canListAdmins,
  canWriteMatchingPolicy,
} from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { MatchingPolicy } from '@/shared/types/p2p'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

/** `selected` = 패널로 연 정책 버전 id */
const LIST_DEFAULTS = { selected: '' }

export function MatchingPolicyPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canHistory = canListAdmins()
  const canWrite = canWriteMatchingPolicy()
  const list = useListParams(LIST_DEFAULTS)
  const page = list.page
  /** 새 버전 Drawer를 채울 버전 (null = 닫힘) */
  const [createBase, setCreateBase] = useState<MatchingPolicy | null>(null)

  const activeQuery = useQuery({
    queryKey: ['matching-policy-active'],
    queryFn: () => matchingPoliciesApi.getActive(),
  })

  const historyQuery = useQuery({
    queryKey: ['matching-policies', page],
    queryFn: () => matchingPoliciesApi.search({ page, size: PAGE_SIZE }),
    enabled: canHistory,
    placeholderData: keepPreviousData,
  })
  const rows = historyQuery.data?.items ?? []
  const total = historyQuery.data?.pagination.totalItems ?? 0

  const selection = useListSelection<MatchingPolicy>({
    rows,
    rowKey: (r) => r.id,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const selectedIndex = selection.selectedRow
    ? rows.indexOf(selection.selectedRow)
    : -1
  // 목록은 적용 시작 최신순(서버 정렬). 직전 버전은 바로 아래 행이고,
  // 페이지 마지막 행이면 다음 페이지 첫 건을 한 건만 가져온다.
  const previousOnNextPage =
    selectedIndex === rows.length - 1 && page * PAGE_SIZE < total
  const previousQuery = useQuery({
    queryKey: ['matching-policies', 'at', page * PAGE_SIZE + 1],
    queryFn: () =>
      matchingPoliciesApi.search({ page: page * PAGE_SIZE + 1, size: 1 }),
    enabled: canHistory && previousOnNextPage,
  })
  const previous =
    selectedIndex < 0
      ? null
      : selectedIndex < rows.length - 1
        ? rows[selectedIndex + 1]
        : previousOnNextPage
          ? previousQuery.data?.items[0]
          : null

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['matching-policy-active'] })
    await queryClient.invalidateQueries({ queryKey: ['matching-policies'] })
  }

  if (
    activeQuery.isError &&
    activeQuery.error instanceof ApiError &&
    activeQuery.error.statusCode === 403
  ) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title={matchingPolicyLabels.emptyNoPermissionTitle}
          description={matchingPolicyLabels.emptyNoPermissionDescription}
          actionLabel="홈으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  const active = activeQuery.data
  const selectedRow = selection.selectedRow
  const panel = selectedRow ? (
    <MatchingPolicySidePanel
      key={selectedRow.id}
      policy={selectedRow}
      previous={previous}
      previousError={previousOnNextPage && previousQuery.isError}
      canWrite={canWrite}
      onClose={selection.close}
      onCreateFrom={setCreateBase}
    />
  ) : null

  return (
    <ListDetailLayout panel={panel}>
      <div className="p-[var(--space-page)]">
        <PageHeader
          title={matchingPolicyLabels.pageTitle}
          actions={
            canWrite && active ? (
              <Button size="sm" onClick={() => setCreateBase(active)}>
                {matchingPolicyLabels.createCta}
              </Button>
            ) : null
          }
        />
        <DataNotice>
          정책 변경은 기존 주문·거래에 소급하지 않아요. 판매 주문과 거래는 생성
          시점 값을 스냅샷으로 저장해요. 새 버전은 시스템 관리자만 만들 수 있어요.
        </DataNotice>

        <Section title="현재 정책" className="mb-8">
          {activeQuery.isLoading ? (
            <TableSkeleton />
          ) : active ? (
            <Surface>
              <div className="mb-3">
                <Badge tone="success">활성</Badge>
              </div>
              <PolicyFields policy={active} />
            </Surface>
          ) : (
            <EmptyState title="활성 정책이 없어요" />
          )}
        </Section>

        <Section title="변경 이력">
          {!canHistory ? (
            <EmptyState
              title={matchingPolicyLabels.emptyNoPermissionTitle}
              description={matchingPolicyLabels.emptyNoPermissionDescription}
            />
          ) : historyQuery.isLoading ? (
            <TableSkeleton />
          ) : historyQuery.isError ? (
            <ListError
              error={historyQuery.error}
              onRetry={() => void historyQuery.refetch()}
            />
          ) : (
            <>
              <DataTable<MatchingPolicy>
                rows={rows}
                stale={historyQuery.isPlaceholderData}
                rowKey={(r) => r.id}
                selectedKey={selection.selected || undefined}
                keyboardNav
                onRowClick={(r) => selection.open(r.id)}
                columns={[
                  {
                    key: 'active',
                    header: '상태',
                    render: (r) => (
                      <Badge tone={r.isActive ? 'success' : 'neutral'}>
                        {r.isActive ? '활성' : '이전'}
                      </Badge>
                    ),
                  },
                  {
                    key: 'split',
                    header: '최소 분할',
                    render: (r) => formatSplitRatio(r.minSplitRatioBps),
                  },
                  {
                    key: 'pay',
                    header: '입금 제한',
                    render: (r) => formatSeconds(r.buyerPaymentTimeoutSeconds),
                  },
                  {
                    key: 'confirm',
                    header: '확인 제한',
                    render: (r) =>
                      formatSeconds(r.sellerConfirmationTimeoutSeconds),
                  },
                  {
                    key: 'rematch',
                    header: '재매칭',
                    align: 'right',
                    render: (r) => `${r.maxRematchCount}회`,
                  },
                  {
                    key: 'from',
                    header: '적용 시작',
                    render: (r) => formatDateTime(r.effectiveFrom),
                  },
                  {
                    key: 'reason',
                    header: '사유',
                    render: (r) => r.reason ?? '—',
                  },
                ]}
              />
              <Pagination
                page={page}
                size={PAGE_SIZE}
                total={total}
                onPageChange={list.setPage}
              />
            </>
          )}
        </Section>

        {createBase ? (
          <CreateMatchingPolicyDrawer
            open
            base={createBase}
            onClose={() => setCreateBase(null)}
            onCreated={async (created) => {
              await refresh()
              setCreateBase(null)
              // 새 버전은 최신순 맨 위 — 1페이지에서 패널로 연다
              list.set({ selected: created.id })
            }}
          />
        ) : null}
      </div>
    </ListDetailLayout>
  )
}

function PolicyFields({ policy }: { policy: MatchingPolicy }) {
  return (
    <DefinitionList
      columns={2}
      items={[
        ...POLICY_VALUE_FIELDS.map((field) => ({
          label: field.label,
          value: field.format(policy),
        })),
        { label: '적용 시작', value: formatDateTime(policy.effectiveFrom) },
        { label: '사유', value: policy.reason ?? '—' },
      ]}
    />
  )
}
