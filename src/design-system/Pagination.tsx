import { Button } from './Button'

type Props = {
  page: number
  size: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, size, total, onPageChange }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / size))
  const safePage = Math.min(Math.max(1, page), totalPages)

  if (total === 0) return null

  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <p className="text-caption text-text-secondary">
        총 {total.toLocaleString('ko-KR')}건 · {safePage} / {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          이전
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          다음
        </Button>
      </div>
    </div>
  )
}
