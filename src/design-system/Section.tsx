import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

type Props = {
  title: string
  description?: string
  children: ReactNode
  className?: string
  actions?: ReactNode
}

export function Section({
  title,
  description,
  children,
  className,
  actions,
}: Props) {
  return (
    <section className={cn(className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-section font-semibold text-text">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      {children}
    </section>
  )
}
