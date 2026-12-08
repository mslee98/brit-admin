import { cn } from '@/shared/lib/utils'

/**
 * 목록을 처음 불러오는 동안 보여주는 표 모양 자리 (B-10).
 * 문장 한 줄 → 표로 바뀌며 화면이 뛰지 않게 머리줄·행 높이를 표와 똑같이 맞춘다.
 */
export function TableSkeleton({
  rows = 8,
  columns = 5,
  className,
}: {
  rows?: number
  columns?: number
  className?: string
}) {
  const cols = Array.from({ length: columns }, (_, i) => i)
  return (
    <div
      role="status"
      aria-label="불러오는 중이에요"
      className={cn('overflow-clip rounded-ds border border-border bg-surface', className)}
    >
      <div className="flex h-[var(--table-header-h)] items-center gap-6 border-b border-border bg-[var(--table-header-bg)] px-[var(--table-cell-px)]">
        {cols.map((c) => (
          <span key={c} className="h-3 flex-1 rounded bg-[var(--border)]" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div
          key={r}
          className="flex h-[var(--table-row-h)] items-center gap-6 border-b border-border px-[var(--table-cell-px)] last:border-b-0"
        >
          {cols.map((c) => (
            <span
              key={c}
              className="h-3 flex-1 animate-pulse rounded bg-bg"
              // 열마다 길이를 조금씩 달리해 실제 표처럼 보이게 한다
              style={{ maxWidth: `${60 + ((r + c) % 4) * 10}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
