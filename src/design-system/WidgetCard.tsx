import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Props = {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  /** Stretch to fill a tall bento cell */
  fill?: boolean
}

/**
 * Entity 360 개요·벤토 셀용 카드 껍데기.
 * 도메인 로직 없이 제목·액션·본문만 담는다.
 */
export function WidgetCard({
  title,
  description,
  action,
  children,
  className,
  fill = false,
}: Props) {
  return (
    <section
      className={cn(
        'rounded-[var(--card-radius)] border border-border bg-surface p-[var(--card-padding)]',
        fill && 'flex h-full min-h-0 flex-col',
        className,
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-section font-semibold text-text">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={cn(fill && 'min-h-0 flex-1')}>{children}</div>
    </section>
  )
}
