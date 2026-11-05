import { cn } from '@/shared/lib/utils'
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Input } from './Form'

export type AutocompleteOptionState = {
  active: boolean
}

type Props<T> = {
  query: string
  onQueryChange: (query: string) => void
  options: T[]
  getOptionKey: (option: T) => string
  renderOption: (option: T, state: AutocompleteOptionState) => ReactNode
  onSelect: (option: T) => void
  /** 이 글자 수 이상일 때만 패널을 열어요. 기본 1 */
  minQueryLength?: number
  isLoading?: boolean
  disabled?: boolean
  placeholder?: string
  emptyText?: string
  loadingText?: string
  /** 패널을 강제로 닫을 때 (선택 완료 등) */
  forceClosed?: boolean
  className?: string
  inputClassName?: string
  /** 드롭다운 최대 높이(px). 기본 224 */
  maxListHeight?: number
}

type PanelBox = {
  top: number
  left: number
  width: number
}

/**
 * 입력창 아래 떠 있는 자동완성 패널.
 * 드로어 스크롤에 잘리지 않도록 body portal + fixed 위치를 써요.
 * ActionMenu와 같은 border / surface / shadow-sm 토큰을 따릅니다.
 */
export function Autocomplete<T>({
  query,
  onQueryChange,
  options,
  getOptionKey,
  renderOption,
  onSelect,
  minQueryLength = 1,
  isLoading = false,
  disabled = false,
  placeholder,
  emptyText = '결과가 없어요.',
  loadingText = '불러오는 중이에요…',
  forceClosed = false,
  className,
  inputClassName,
  maxListHeight = 224,
}: Props<T>) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [box, setBox] = useState<PanelBox | null>(null)

  const queryReady = query.trim().length >= minQueryLength
  const panelOpen =
    !forceClosed && !disabled && open && queryReady

  const updateBox = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setBox({
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
    })
  }, [])

  useLayoutEffect(() => {
    if (!panelOpen) {
      setBox(null)
      return
    }
    updateBox()
  }, [panelOpen, query, options.length, isLoading, updateBox])

  useEffect(() => {
    if (!panelOpen) return

    function onReposition() {
      updateBox()
    }

    window.addEventListener('resize', onReposition)
    // 드로어 본문 스크롤 포함
    window.addEventListener('scroll', onReposition, true)
    return () => {
      window.removeEventListener('resize', onReposition)
      window.removeEventListener('scroll', onReposition, true)
    }
  }, [panelOpen, updateBox])

  useEffect(() => {
    setActiveIndex(0)
  }, [query, options])

  useEffect(() => {
    if (!panelOpen) return

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [panelOpen])

  function selectAt(index: number) {
    const option = options[index]
    if (!option) return
    onSelect(option)
    setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!queryReady || forceClosed) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      if (options.length === 0) return
      setActiveIndex((i) => (i + 1) % options.length)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (options.length === 0) return
      setActiveIndex((i) => (i - 1 + options.length) % options.length)
      return
    }
    if (event.key === 'Enter') {
      if (!panelOpen || options.length === 0) return
      event.preventDefault()
      selectAt(activeIndex)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
    }
  }

  const panelStyle: CSSProperties | undefined = box
    ? {
        top: box.top,
        left: box.left,
        width: box.width,
        maxHeight: maxListHeight,
      }
    : undefined

  const panel =
    panelOpen && box
      ? createPortal(
          <div
            ref={panelRef}
            id={listId}
            role="listbox"
            style={panelStyle}
            className="fixed z-[60] overflow-auto rounded-ds-sm border border-border bg-surface py-1 shadow-sm"
          >
            {isLoading ? (
              <p className="px-3 py-2.5 text-sm text-text-tertiary">
                {loadingText}
              </p>
            ) : options.length === 0 ? (
              <p className="px-3 py-2.5 text-sm text-text-tertiary">{emptyText}</p>
            ) : (
              options.map((option, index) => {
                const key = getOptionKey(option)
                const active = index === activeIndex
                return (
                  <button
                    key={key}
                    id={`${listId}-opt-${key}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={cn(
                      'flex w-full flex-col px-3 py-2 text-left transition-colors',
                      active ? 'bg-brand-soft' : 'hover:bg-bg',
                    )}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      selectAt(index)
                    }}
                  >
                    {renderOption(option, { active })}
                  </button>
                )
              })
            )}
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <Input
        ref={inputRef}
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={panelOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          panelOpen && options[activeIndex]
            ? `${listId}-opt-${getOptionKey(options[activeIndex])}`
            : undefined
        }
        className={inputClassName}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onQueryChange(e.target.value)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
      />
      {panel}
    </div>
  )
}
