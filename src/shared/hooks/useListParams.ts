import { useCallback, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

type Defaults = Record<string, string>

/**
 * 목록 화면의 검색어·필터·페이지를 URL 쿼리에 둔다.
 * 상세 화면에 다녀오거나 새로고침해도 같은 목록으로 돌아온다 (docs/list-side-panel-design.md B-2).
 *
 * - 기본값과 같은 값은 URL에서 지워 주소를 짧게 유지한다.
 * - 필터를 바꾸면 페이지는 1로 돌아간다 (`setPage`는 예외).
 * - 목록 안 이동은 `replace` — 뒤로 가기가 필터 변경 이력으로 채워지지 않는다.
 */
export function useListParams<D extends Defaults>(defaults: D) {
  const [searchParams, setSearchParams] = useSearchParams()
  // 화면마다 상수 객체라 바뀌지 않는다 — 렌더마다 새 객체여도 의존성에서 뺀다.
  const defaultsRef = useRef(defaults)

  const values = useMemo(() => {
    const out = {} as { [K in keyof D]: string }
    const base = defaultsRef.current
    for (const key of Object.keys(base) as (keyof D & string)[]) {
      out[key] = searchParams.get(key) ?? base[key]
    }
    return out
  }, [searchParams])

  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const write = useCallback(
    (patch: Partial<Record<string, string>>, keepPage: boolean) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(patch)) {
            const fallback = key === 'page' ? '1' : defaultsRef.current[key]
            if (value == null || value === '' || value === fallback) {
              next.delete(key)
            } else {
              next.set(key, value)
            }
          }
          if (!keepPage) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  /**
   * 필터·검색어 변경 — 페이지는 1로.
   * 선택·패널처럼 목록 범위를 바꾸지 않는 값은 `{ keepPage: true }`.
   * 한 번에 여러 키를 바꿀 때는 호출을 나누지 말고 patch 하나로 넘긴다
   * (setSearchParams는 같은 렌더의 값을 기준으로 계산해 연속 호출이 덮어쓴다).
   */
  const set = useCallback(
    (
      patch: Partial<{ [K in keyof D]: string }>,
      options?: { keepPage?: boolean },
    ) =>
      write(
        patch as Partial<Record<string, string>>,
        options?.keepPage ?? false,
      ),
    [write],
  )

  const setPage = useCallback(
    (next: number) => write({ page: String(next) }, true),
    [write],
  )

  /** 이 목록이 쓰는 키만 지운다 (다른 쿼리 — 예: tab — 는 유지하려면 defaults에 넣지 않는다) */
  const reset = useCallback(() => {
    const patch: Record<string, string> = {}
    const base = defaultsRef.current
    for (const key of Object.keys(base)) patch[key] = base[key]
    write(patch, false)
  }, [write])

  return { values, page, set, setPage, reset }
}
