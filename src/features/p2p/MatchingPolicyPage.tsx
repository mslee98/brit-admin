import {
  Badge,
  Button,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  PageHeader,
  Pagination,
  Section,
  Surface,
} from '@/design-system'
import { CreateMatchingPolicyDrawer } from '@/features/p2p/drawers/CreateMatchingPolicyDrawer'
import {
  formatSeconds,
  formatSplitRatio,
  matchingPolicyLabels,
} from '@/features/p2p/lib/p2pCopy'
import { matchingPoliciesApi } from '@/shared/api/matching-policies'
import { ApiError } from '@/shared/api/types'
import {
  canListAdmins,
  canWriteMatchingPolicy,
} from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { MatchingPolicy } from '@/shared/types/p2p'
import { useListParams } from '@/shared/hooks/useListParams'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const PAGE_SIZE = 20

/** 페이지만 URL에 둔다 — 버전 상세에 다녀와도 같은 페이지 */
const LIST_DEFAULTS = {}

export function MatchingPolicyPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canHistory = canListAdmins()
  const canWrite = canWriteMatchingPolicy()
  const list = useListParams(LIST_DEFAULTS)
  const page = list.page
  const [createOpen, setCreateOpen] = useState(false)

  const activeQuery = useQuery({
    queryKey: ['matching-policy-active'],
    queryFn: () => matchingPoliciesApi.getActive(),
  })

  const historyQuery = useQuery({
    queryKey: ['matching-policies', page],
    queryFn: () => matchingPoliciesApi.search({ page, size: PAGE_SIZE }),
    enabled: canHistory,
  })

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

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title={matchingPolicyLabels.pageTitle}
        actions={
          canWrite ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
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
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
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
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (
          <>
            <DataTable<MatchingPolicy>
              rows={historyQuery.data?.items ?? []}
              rowKey={(r) => r.id}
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
              total={historyQuery.data?.pagination.totalItems ?? 0}
              onPageChange={list.setPage}
            />
          </>
        )}
      </Section>

      {active ? (
        <CreateMatchingPolicyDrawer
          open={createOpen}
          current={active}
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            await refresh()
            setCreateOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}

function PolicyFields({ policy }: { policy: MatchingPolicy }) {
  return (
    <DefinitionList
      columns={2}
      items={[
        {
          label: '최소 분할',
          value: formatSplitRatio(policy.minSplitRatioBps),
        },
        {
          label: '입금 제한',
          value: formatSeconds(policy.buyerPaymentTimeoutSeconds),
        },
        {
          label: '확인 제한',
          value: formatSeconds(policy.sellerConfirmationTimeoutSeconds),
        },
        { label: '최대 재매칭', value: `${policy.maxRematchCount}회` },
        { label: '적용 시작', value: formatDateTime(policy.effectiveFrom) },
        { label: '사유', value: policy.reason ?? '—' },
      ]}
    />
  )
}
