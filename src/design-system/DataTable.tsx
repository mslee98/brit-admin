import { cn } from '@/shared/lib/utils'
import { useEffect, useRef, type ReactNode } from 'react'

export type DataTableColumn<T> = {
  key: string
  header: string
  className?: string
  /** 금액·건수는 'right' — 자릿수 정렬(tabular-nums)과 함께 쓴다 */
  align?: 'left' | 'right' | 'center'
  render: (row: T) => ReactNode
  /**
   * 표 폭이 좁을 때(48rem 미만 — 목록 + 사이드 패널 분할) 숨긴다.
   * 사이드 패널에 같은 값이 있는 보조 열에만 쓴다. 행 식별·상태·금액 열에는 쓰지 않는다.
   */
  hideWhenNarrow?: boolean
}

type Column<T> = DataTableColumn<T>

const alignClass = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const

type Props<T> = {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  empty?: ReactNode
  /** When false, omit outer border/radius (use inside Surface) */
  framed?: boolean
  /** 이전 결과를 보여주며 새로 불러오는 중 — 흐리게 표시 (`placeholderData`) */
  stale?: boolean
  /** 사이드 패널에 열린 행 — 왼쪽 파란 막대 + 옅은 배경 */
  selectedKey?: string | null
  /**
   * ↑/↓ (j/k) 로 `onRowClick`을 이전·다음 행에 호출한다.
   * 입력 칸에 포커스가 있거나 모달이 떠 있으면 동작하지 않는다.
   */
  keyboardNav?: boolean
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
  )
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  empty,
  framed = true,
  stale = false,
  selectedKey = null,
  keyboardNav = false,
}: Props<T>) {
  const bodyRef = useRef<HTMLTableSectionElement>(null)
  const navRef = useRef({ rows, rowKey, onRowClick, selectedKey })
  navRef.current = { rows, rowKey, onRowClick, selectedKey }

  useEffect(() => {
    if (!keyboardNav) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const down = e.key === 'ArrowDown' || e.key === 'j'
      const up = e.key === 'ArrowUp' || e.key === 'k'
      if (!down && !up) return
      if (isTypingTarget(e.target)) return
      if (document.querySelector('[aria-modal="true"]')) return
      if (document.querySelector('[data-side-panel-step]')) return
      const { rows: list, rowKey: keyOf, onRowClick: select, selectedKey: current } =
        navRef.current
      if (!select || list.length === 0) return
      const index = current == null ? -1 : list.findIndex((r) => keyOf(r) === current)
      const nextIndex =
        index < 0 ? 0 : Math.min(list.length - 1, Math.max(0, index + (down ? 1 : -1)))
      if (nextIndex === index) return
      e.preventDefault()
      select(list[nextIndex])
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [keyboardNav])

  // 선택 행이 바뀌면 화면 안으로 스크롤한다 (키보드 이동·다음 건 자동)
  useEffect(() => {
    if (selectedKey == null || !bodyRef.current) return
    const row = bodyRef.current.querySelector<HTMLElement>(
      `[data-row-key="${CSS.escape(selectedKey)}"]`,
    )
    row?.scrollIntoView({ block: 'nearest' })
  }, [selectedKey])

  if (rows.length === 0) {
    return (
      <div
        className={cn(
          'bg-surface',
          framed && 'rounded-ds border border-border',
        )}
      >
        {empty ?? (
          <p className="px-4 py-10 text-center text-sm text-text-secondary">
            데이터가 없습니다.
          </p>
        )}
      </div>
    )
  }

  return (
    // overflow-hidden/-auto는 스크롤 기준이 되어 머리줄 sticky가 안 먹는다(B-7).
    // clip은 스크롤 기준을 만들지 않으면서 둥근 모서리는 잘라낸다. 가로로 넘치면 바깥 목록 영역이 스크롤한다.
    <div
      className={cn(
        '@container overflow-clip bg-surface transition-opacity duration-[var(--duration-fast)]',
        framed && 'rounded-ds border border-border',
        stale && 'opacity-60',
      )}
      aria-busy={stale || undefined}
    >
      <div>
        {/* separate: collapse 모드에서는 sticky 머리줄의 아래 선이 스크롤과 함께 사라진다 */}
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'sticky top-0 z-[1] h-[var(--table-header-h)] whitespace-nowrap border-b border-border bg-[var(--table-header-bg)] px-[var(--table-cell-px)] text-label font-medium text-text-secondary',
                    alignClass[col.align ?? 'left'],
                    col.hideWhenNarrow && '@max-3xl:hidden',
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {rows.map((row) => {
              const key = rowKey(row)
              const selected = selectedKey != null && key === selectedKey
              return (
              <tr
                key={key}
                data-row-key={key}
                aria-selected={selectedKey != null ? selected : undefined}
                className={cn(
                  'group',
                  onRowClick &&
                    'cursor-pointer transition-colors hover:bg-[var(--table-row-hover)]',
                  selected &&
                    'bg-[var(--table-row-selected)] hover:bg-[var(--table-row-selected)]',
                )}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'h-[var(--table-row-h)] border-b border-border px-[var(--table-cell-px)] py-2 text-sm text-text-body group-last:border-b-0',
                      // 선택 행 왼쪽 파란 막대 — tr 그림자는 separate 표에서 브라우저마다 달라 첫 칸에 그린다
                      selected && 'first:shadow-[inset_3px_0_0_var(--brand)]',
                      alignClass[col.align ?? 'left'],
                      col.hideWhenNarrow && '@max-3xl:hidden',
                      col.className,
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
