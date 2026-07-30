import { metricsApi } from '@/shared/api/mock'
import { cn } from '@/shared/lib/utils'
import type { CsMetricTone } from '@/shared/types/metrics'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

const valueTone: Record<CsMetricTone, string> = {
  neutral: 'text-text',
  brand: 'text-brand',
  warning: 'text-warning',
  danger: 'text-danger',
}

export function HeaderMetrics() {
  const { data, isLoading } = useQuery({
    queryKey: ['cs-metrics'],
    queryFn: () => metricsApi.getSummary(),
    refetchInterval: 30_000,
  })

  if (isLoading && !data) {
    return (
      <div className="flex items-center gap-4 text-label text-text-tertiary">
        지표 불러오는 중…
      </div>
    )
  }

  if (!data) return null

  return (
    <div
      className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto px-2"
      role="status"
      aria-label="CS 운영 지표"
    >
      {data.metrics.map((m, i) => {
        const content = (
          <>
            <span className="text-caption text-text-secondary">{m.label}</span>
            <span
              className={cn(
                'text-sm font-bold tabular-nums',
                valueTone[m.tone],
              )}
            >
              {m.value.toLocaleString('ko-KR')}
            </span>
          </>
        )

        return (
          <div key={m.id} className="flex items-center gap-1">
            {i > 0 ? (
              <span
                className="mx-2 h-4 w-px shrink-0 bg-border"
                aria-hidden
              />
            ) : null}
            {m.href ? (
              <Link
                to={m.href}
                className="inline-flex items-baseline gap-1.5 rounded-ds-sm px-1.5 py-0.5 hover:bg-bg"
              >
                {content}
              </Link>
            ) : (
              <span className="inline-flex items-baseline gap-1.5 px-1.5 py-0.5">
                {content}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
