import { EmptyState } from '@/design-system'
import {
  WORKBENCH_TYPE_LABEL,
  type WorkbenchType,
  workbenchPath,
} from '@/features/workbench/workbenchTypes'
import { opsSummaryApi } from '@/shared/api/ops-summary'
import { cn } from '@/shared/lib/utils'
import type { AdminOpsSummary } from '@/shared/types/metrics'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, ListTodo } from 'lucide-react'
import { Link } from 'react-router-dom'

type ActionItem = {
  id: string
  label: string
  count: number
  href: string
}

function buildActions(summary: AdminOpsSummary): ActionItem[] {
  return [
    {
      id: 'unassigned',
      label: '미배정 분쟁',
      count: summary.unassignedDisputes,
      href: workbenchPath('dispute'),
    },
    {
      id: 'recon',
      label: WORKBENCH_TYPE_LABEL.recon,
      count: summary.reconQueueCount,
      href: '/partners/reconciliations',
    },
    {
      id: 'registration',
      label: WORKBENCH_TYPE_LABEL.registration,
      count: summary.pendingRegistrations,
      href: '/users/approvals',
    },
    {
      id: 'bank',
      label: WORKBENCH_TYPE_LABEL.bank,
      count: summary.pendingBankAccountChanges,
      href: '/users/bank-changes',
    },
    {
      id: 'purchase',
      label: WORKBENCH_TYPE_LABEL.purchase,
      count: summary.pendingCoinPurchases,
      href: '/coin-purchases',
    },
    {
      id: 'timeout',
      label: WORKBENCH_TYPE_LABEL.timeout,
      count: summary.timedOutTrades,
      href: '/trades?tab=TIMEOUT',
    },
    {
      id: 'disputes',
      label: '열린 분쟁',
      count: summary.openDisputes,
      href: workbenchPath('dispute'),
    },
  ]
}

type Props = {
  /** 현재 Workbench type — stub일 때 Phase 2 안내 문구에 사용 */
  currentType?: WorkbenchType
  title?: string
  description?: string
}

export function NextActionPanel({
  currentType,
  title = '다음에 처리할 업무',
  description = '대기 중인 운영 업무를 고르면 해당 큐로 이동해요.',
}: Props) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['ops-summary'],
    queryFn: () => opsSummaryApi.get(),
    refetchInterval: 30_000,
  })

  if (isLoading && !data) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <EmptyState
          title="운영 현황을 불러오지 못했어요"
          description="잠시 후 다시 시도해 주세요."
        />
      </div>
    )
  }

  const pending = buildActions(data).filter((item) => item.count > 0)
  const stubNote =
    currentType && currentType !== 'dispute'
      ? `${WORKBENCH_TYPE_LABEL[currentType]} 본문은 Phase 2에서 연결돼요. 지금은 다른 대기 업무로 이동할 수 있어요.`
      : null

  if (pending.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8">
        {stubNote ? (
          <p className="max-w-md text-center text-sm text-text-secondary">
            {stubNote}
          </p>
        ) : null}
        <EmptyState
          title="지금 처리할 대기 업무가 없어요"
          description="새 접수가 오면 여기에 우선순위가 보여요. 왼쪽 목록에서 분쟁을 고를 수도 있어요."
          icon={<CheckCircle2 size={28} strokeWidth={1.5} />}
        />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto p-6">
      <div className="mb-5 flex items-start gap-3">
        <ListTodo
          size={22}
          strokeWidth={1.75}
          className="mt-0.5 shrink-0 text-text-tertiary"
        />
        <div>
          <h2 className="text-base font-semibold text-text">{title}</h2>
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
          {stubNote ? (
            <p className="mt-2 text-sm text-text-tertiary">{stubNote}</p>
          ) : null}
        </div>
      </div>
      <ul className="flex max-w-xl flex-col gap-2">
        {pending.map((item) => (
          <li key={item.id}>
            <Link
              to={item.href}
              className={cn(
                'flex items-center justify-between gap-3 rounded-ds-sm border border-border px-4 py-3 transition-colors hover:bg-bg',
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-text">
                  {item.label}
                </p>
                <p className="mt-0.5 text-sm text-text-tertiary">
                  {item.count.toLocaleString('ko-KR')}건 대기
                </p>
              </div>
              <span className="inline-flex h-8 shrink-0 items-center rounded-ds-sm bg-brand px-3 text-sm font-medium text-white">
                이동
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
