import { cn } from '@/shared/lib/utils'
import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react'

export type ActionMenuItem = {
  id: string
  label: string
  onSelect: () => void
  tone?: 'neutral' | 'danger'
  disabled?: boolean
}

type Props = {
  /** Prefer a single `Button` (or other interactive element) as the trigger */
  children: ReactNode
  items: ActionMenuItem[]
  align?: 'start' | 'end'
  className?: string
}

/**
 * Lightweight header action menu (no Radix).
 * Closes on outside click, Escape, and after selecting an item.
 */
export function ActionMenu({
  children,
  items,
  align = 'end',
  className,
}: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return

    function onPointerDown(event: globalThis.MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const child = Children.only(children)
  const trigger = isValidElement(child)
    ? cloneElement(child as ReactElement<{
        onClick?: (event: MouseEvent) => void
        'aria-haspopup'?: string
        'aria-expanded'?: boolean
        'aria-controls'?: string
      }>, {
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': menuId,
        onClick: (event: MouseEvent) => {
          ;(
            child as ReactElement<{ onClick?: (event: MouseEvent) => void }>
          ).props.onClick?.(event)
          setOpen((prev) => !prev)
        },
      })
    : child

  return (
    <div ref={rootRef} className={cn('relative inline-flex', className)}>
      {trigger}
      {open ? (
        <ul
          id={menuId}
          role="menu"
          className={cn(
            'absolute top-full z-40 mt-1 min-w-44 rounded-ds-sm border border-border bg-surface py-1 shadow-sm',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item) => (
            <li key={item.id} role="none">
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                className={cn(
                  'flex w-full px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                  item.tone === 'danger'
                    ? 'text-danger hover:bg-danger-soft'
                    : 'text-text hover:bg-bg',
                )}
                onClick={() => {
                  if (item.disabled) return
                  setOpen(false)
                  item.onSelect()
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
