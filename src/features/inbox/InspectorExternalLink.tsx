import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

export function InspectorExternalLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-sm font-medium text-text-secondary hover:text-text"
    >
      {children}
      <ArrowUpRight size={14} strokeWidth={1.75} />
    </a>
  )
}
