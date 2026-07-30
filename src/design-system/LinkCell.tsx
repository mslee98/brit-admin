import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  to: string
  children: ReactNode
  className?: string
  onClick?: (e: React.MouseEvent) => void
}

export function LinkCell({ to, children, className, onClick }: Props) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        'font-medium text-brand hover:underline',
        className,
      )}
    >
      {children}
    </Link>
  )
}
