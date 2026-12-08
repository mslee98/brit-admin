import { useEffect, useRef } from 'react'

type Options<R> = {
  rows: R[]
  rowKey: (row: R) => string
  /** 지금 패널로 연 행 키 (URL 값). 없으면 '' */
  selected: string
  /** 선택을 바꾼다. '' = 패널 닫기. 보통 `list.set({ selected: key }, { keepPage: true })` */
  onChange: (key: string) => void
}

/**
 * 목록 + 사이드 패널의 행 선택.
 *
 * `openNext`: 처리를 끝낸 뒤 다음 건을 연다. 처리 후 목록을 다시 불러오면 끝낸 행이
 * 이미 빠져 있으므로, 마지막으로 본 위치를 기억해 두고 그 자리(=원래 다음 건)를 연다.
 * 다음 건이 없으면 이전 건, 그것도 없으면 패널을 닫는다.
 */
export function useListSelection<R>({ rows, rowKey, selected, onChange }: Options<R>) {
  const index = selected ? rows.findIndex((row) => rowKey(row) === selected) : -1
  const lastIndexRef = useRef(-1)

  useEffect(() => {
    if (index >= 0) lastIndexRef.current = index
  }, [index])

  function openNext() {
    const current = rows.findIndex((row) => rowKey(row) === selected)
    let next: R | undefined
    if (current >= 0) {
      next = rows[current + 1] ?? rows[current - 1]
    } else if (lastIndexRef.current >= 0) {
      const at = lastIndexRef.current
      next = rows[at] ?? rows[at - 1]
    }
    onChange(next && rowKey(next) !== selected ? rowKey(next) : '')
  }

  return {
    selected,
    selectedRow: index >= 0 ? rows[index] : undefined,
    open: (key: string) => onChange(key),
    close: () => onChange(''),
    openNext,
  }
}
