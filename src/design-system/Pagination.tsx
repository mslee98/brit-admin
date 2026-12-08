import { cn } from '@/shared/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Props = {
  page: number
  size: number
  total: number
  onPageChange: (page: number) => void
}

/** 현재 페이지 앞뒤로 보여줄 페이지 수 */
const SIBLINGS = 2

/**
 * 보여줄 페이지 번호 목록. 처음·끝은 항상, 현재 ±2, 사이가 비면 '…'.
 * 예) 12쪽 중 6쪽 → 1 … 4 5 6 7 8 … 12
 */
function pageItems(current: number, totalPages: number): Array<number | 'gap'> {
  const pages = new Set<number>([1, totalPages])
  for (let p = current - SIBLINGS; p <= current + SIBLINGS; p += 1) {
    if (p >= 1 && p <= totalPages) pages.add(p)
  }
  const sorted = [...pages].sort((a, b) => a - b)
  const items: Array<number | 'gap'> = []
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1]
    if (prev !== undefined && p - prev > 1) {
      // 한 칸만 빠지면 '…' 대신 그 번호를 보여준다
      if (p - prev === 2) items.push(prev + 1)
      else items.push('gap')
    }
    items.push(p)
  })
  return items
}

const cellClass =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-[var(--control-radius)] px-2 text-sm tabular-nums transition-colors'

export function Pagination({ page, size, total, onPageChange }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / size))
  const safePage = Math.min(Math.max(1, page), totalPages)

  if (total === 0) return null

  return (
    <nav
      aria-label="페이지"
      className="mt-4 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-text-secondary">
        총 {total.toLocaleString('ko-KR')}건
      </p>
      {totalPages > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="이전 페이지"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className={cn(
              cellClass,
              'text-text-secondary hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40',
            )}
          >
            <ChevronLeft size={16} />
          </button>
          {pageItems(safePage, totalPages).map((item, i) =>
            item === 'gap' ? (
              <span key={`gap-${i}`} className={cn(cellClass, 'text-text-tertiary')}>
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === safePage ? 'page' : undefined}
                onClick={() => onPageChange(item)}
                className={cn(
                  cellClass,
                  item === safePage
                    ? 'bg-brand-soft font-semibold text-brand'
                    : 'text-text-secondary hover:bg-bg',
                )}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="다음 페이지"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className={cn(
              cellClass,
              'text-text-secondary hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40',
            )}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      ) : null}
    </nav>
  )
}
