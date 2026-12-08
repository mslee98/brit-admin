import { opsSummaryApi } from '@/shared/api/ops-summary'
import { cn } from '@/shared/lib/utils'
import type { AdminOpsSummary, CsMetricTone } from '@/shared/types/metrics'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

const valueTone: Record<CsMetricTone, string> = {
  neutral: 'text-text',
  brand: 'text-brand',
  warning: 'text-warning',
  danger: 'text-danger',
}

type MetricView = {
  id: string
  label: string
  value: number
  tone: CsMetricTone
  href: string
}

/** 글로벌 Header — 위험 신호만. 대기 건수는 Workbench 탭. */
function toMetrics(summary: AdminOpsSummary): MetricView[] {
  return [
    {
      id: 'unassigned',
      label: '미배정 분쟁',
      value: summary.unassignedDisputes,
      tone: summary.unassignedDisputes > 0 ? 'warning' : 'neutral',
      href: '/workbench?type=dispute',
    },
    {
      id: 'recon',
      label: '결과 확인 대기',
      value: summary.reconQueueCount,
      tone: summary.reconQueueCount > 0 ? 'danger' : 'neutral',
      href: '/workbench?type=recon',
    },
  ]
}

export function HeaderMetrics() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['ops-summary'],
    queryFn: () => opsSummaryApi.get(),
    refetchInterval: 30_000,
  })

  if (isLoading && !data) {
    return (
      <div className="flex items-center gap-4 text-sm text-text-tertiary">
        지표 불러오는 중이에요…
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="flex items-center gap-4 text-sm text-text-tertiary">
        운영 지표를 불러오지 못했어요.
      </div>
    )
  }

  const metrics = toMetrics(data)

  return (
    <div
      className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto px-2"
      role="status"
      aria-label="운영 위험 지표"
    >
      {metrics.map((metric, index) => (
        <div key={metric.id} className="flex items-center gap-1">
          {index > 0 ? (
            <span className="mx-2 h-4 w-px shrink-0 bg-border" aria-hidden />
          ) : null}
          <Link
            to={metric.href}
            className="inline-flex items-baseline gap-1.5 rounded-ds-sm px-1.5 py-0.5 hover:bg-bg"
          >
            <span className="text-sm text-text-secondary">{metric.label}</span>
            <span
              className={cn(
                'text-sm font-bold tabular-nums',
                valueTone[metric.tone],
              )}
            >
              {metric.value.toLocaleString('ko-KR')}
            </span>
          </Link>
        </div>
      ))}
    </div>
  )
}
