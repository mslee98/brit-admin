import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

function withReturn(href: string, returnPath: string): string {
  const url = new URL(href, window.location.origin)
  if (!url.searchParams.has('return')) {
    url.searchParams.set('return', returnPath)
  }
  return `${url.pathname}${url.search}${url.hash}`
}

/** Explorer 360으로 같은 탭 이동. return으로 Workbench 복귀. */
export function InspectorExternalLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  const location = useLocation()
  const returnPath = `${location.pathname}${location.search}`
  const to = withReturn(href, returnPath)

  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-sm font-medium text-text-secondary hover:text-text"
    >
      {children}
      <ArrowUpRight size={14} strokeWidth={1.75} />
    </Link>
  )
}
