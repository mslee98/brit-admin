import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Tone = 'neutral' | 'warning' | 'danger'

const toneClass: Record<Tone, string> = {
  neutral: 'border-border bg-bg',
  warning: 'border-warning bg-warning-soft',
  danger: 'border-danger bg-danger-soft',
}

export type OutcomeNoticeItem =
  | string
  | {
      id?: string
      label: string
      onClick?: () => void
    }

function itemKey(item: OutcomeNoticeItem, index: number): string {
  if (typeof item === 'string') return `${index}:${item}`
  return item.id ?? `${index}:${item.label}`
}

function itemLabel(item: OutcomeNoticeItem): string {
  return typeof item === 'string' ? item : item.label
}

function itemOnClick(item: OutcomeNoticeItem): (() => void) | undefined {
  return typeof item === 'string' ? undefined : item.onClick
}

/**
 * Drawer/Confirm 본문·상세 상단용 결과 안내.
 * 문자열 또는 클릭 가능한 `{ label, onClick }` 항목을 지원한다.
 */
export function OutcomeNotice({
  title = '이 조치를 하면',
  items,
  tone = 'neutral',
  className,
}: {
  title?: string
  items: OutcomeNoticeItem[]
  tone?: Tone
  className?: string
}) {
  if (items.length === 0) return null

  return (
    <section
      className={cn(
        'rounded-ds-sm border px-3 py-2.5',
        toneClass[tone],
        className,
      )}
    >
      <h3 className="text-sm font-medium text-text-secondary">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-text-body">
        {items.map((item, index) => {
          const onClick = itemOnClick(item)
          const label = itemLabel(item)
          let body: ReactNode = label
          if (onClick) {
            body = (
              <button
                type="button"
                onClick={onClick}
                className="text-left underline decoration-border underline-offset-2 transition-colors hover:text-brand hover:decoration-brand"
              >
                {label}
              </button>
            )
          }
          return <li key={itemKey(item, index)}>{body}</li>
        })}
      </ul>
    </section>
  )
}
