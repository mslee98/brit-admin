import {
  loadRecentStack,
  subscribeRecentStack,
  type RecentWorkbenchItem,
} from '@/features/workbench/recentStack'
import {
  WORKBENCH_TYPE_LABEL,
  workbenchPath,
} from '@/features/workbench/workbenchTypes'
import { confirmLeaveDraft } from '@/features/workbench/draftStorage'
import { cn } from '@/shared/lib/utils'
import { Clock3 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

export function RecentStackMenu() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<RecentWorkbenchItem[]>(() =>
    loadRecentStack(),
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  useEffect(() => subscribeRecentStack(() => setItems(loadRecentStack())), [])

  useEffect(() => {
    if (!open) return
    function onDocClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  function go(item: RecentWorkbenchItem) {
    const onWorkbench = location.pathname.startsWith('/workbench')
    const currentType = searchParams.get('type') ?? 'dispute'
    const currentId = searchParams.get('id')
    if (
      onWorkbench &&
      currentType === 'dispute' &&
      !confirmLeaveDraft('dispute', currentId)
    ) {
      return
    }
    setOpen(false)
    navigate(workbenchPath(item.type, item.id))
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-ds-sm px-2.5 py-1.5 text-sm transition-colors',
          open
            ? 'bg-brand-soft font-medium text-brand'
            : 'text-text-secondary hover:bg-bg hover:text-text',
        )}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Clock3 size={15} strokeWidth={1.75} />
        최근
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-1 w-72 rounded-ds-md border border-border bg-surface py-1 shadow-md"
        >
          {items.length === 0 ? (
            <p className="px-3 py-2.5 text-sm text-text-tertiary">
              최근 업무가 없어요.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={`${item.type}:${item.id}`}
                type="button"
                role="menuitem"
                className="flex w-full flex-col gap-0.5 px-3 py-2 text-left hover:bg-bg"
                onClick={() => go(item)}
              >
                <span className="truncate text-sm font-medium text-text">
                  {item.title}
                </span>
                <span className="truncate text-sm text-text-tertiary">
                  {WORKBENCH_TYPE_LABEL[item.type]}
                </span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
