import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  to: string
  children: ReactNode
  className?: string
}

export function BackLink({ to, children, className }: Props) {
  return (
    <Link
      to={to}
      className={cn('mb-4 inline-block text-sm text-brand hover:underline', className)}
    >
      {children}
    </Link>
  )
}
