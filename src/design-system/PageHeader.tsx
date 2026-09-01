import type { ReactNode } from 'react'

type Props = {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: Props) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-page-title font-bold leading-tight tracking-tight text-text">
          {title}
        </h1>
        {description ? (
          <div className="mt-1.5 text-sm text-text-secondary">{description}</div>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}
