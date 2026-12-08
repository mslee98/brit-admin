import { cn } from '@/shared/lib/utils'
import { Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

/** 입력이 멈추고 이만큼 지나면 검색한다 */
export const SEARCH_DEBOUNCE_MS = 300

type Props = {
  /** 확정된 검색어 (보통 URL 값) */
  value: string
  /** 디바운스 후·Enter·지우기에서 호출 — 같은 값이면 부르지 않는다 */
  onSearch: (value: string) => void
  placeholder?: string
  className?: string
  /** 디바운스 간격 (ms) */
  debounceMs?: number
  'aria-label'?: string
}

/**
 * 목록 검색 칸 — 글자마다 요청하지 않는다.
 * - 입력을 멈추고 `debounceMs` 뒤 검색, Enter는 즉시, Esc·× 는 지우고 즉시
 * - 바깥 값(초기화·뒤로 가기)이 바뀌면 입력 칸도 따라간다
 */
export function SearchInput({
  value,
  onSearch,
  placeholder = '검색',
  className,
  debounceMs = SEARCH_DEBOUNCE_MS,
  'aria-label': ariaLabel,
}: Props) {
  const [draft, setDraft] = useState(value)
  const committedRef = useRef(value)
  const onSearchRef = useRef(onSearch)
  onSearchRef.current = onSearch

  // 바깥에서 값이 바뀌면(초기화·URL 이동) 입력 칸을 맞춘다.
  useEffect(() => {
    if (value !== committedRef.current) {
      committedRef.current = value
      setDraft(value)
    }
  }, [value])

  function commit(next: string) {
    const trimmed = next.trim()
    if (trimmed === committedRef.current) return
    committedRef.current = trimmed
    onSearchRef.current(trimmed)
  }

  useEffect(() => {
    const trimmed = draft.trim()
    if (trimmed === committedRef.current) return
    const timer = window.setTimeout(() => {
      committedRef.current = trimmed
      onSearchRef.current(trimmed)
    }, debounceMs)
    return () => window.clearTimeout(timer)
  }, [draft, debounceMs])

  return (
    <div className={cn('relative w-full max-w-xs', className)}>
      <Search
        size={16}
        strokeWidth={2}
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
      />
      <input
        type="search"
        value={draft}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit(draft)
          } else if (e.key === 'Escape' && draft) {
            e.preventDefault()
            setDraft('')
            commit('')
          }
        }}
        className="h-[var(--control-h-md)] w-full rounded-[var(--control-radius)] border border-[var(--input-border)] bg-[var(--input-bg)] pl-9 pr-9 text-sm text-text outline-none transition-colors placeholder:text-text-disabled hover:border-text-tertiary focus:border-[var(--input-border-focus)] focus:shadow-[var(--focus-ring)] [&::-webkit-search-cancel-button]:appearance-none"
      />
      {draft ? (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={() => {
            setDraft('')
            commit('')
          }}
          className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-text-tertiary hover:bg-bg hover:text-text"
        >
          <X size={14} strokeWidth={2} />
        </button>
      ) : null}
    </div>
  )
}
