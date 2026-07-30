import { HeaderMetrics } from '@/app/HeaderMetrics'
import { MOCK_SESSION } from '@/mocks/data'
import { cn } from '@/shared/lib/utils'
import {
  MessageSquare,
  Settings2,
  Tags,
  Users,
  Shield,
  type LucideIcon,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
}

type NavGroup = {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: '상담',
    items: [{ to: '/inbox', label: '인박스', icon: MessageSquare }],
  },
  {
    label: '고객',
    items: [{ to: '/customers', label: '사용자 목록', icon: Users }],
  },
  {
    label: '운영',
    items: [
      { to: '/ops/macros', label: '매크로', icon: Settings2 },
      { to: '/ops/tags', label: '태그', icon: Tags },
      { to: '/ops/roles', label: '권한', icon: Shield },
    ],
  },
]

export function AppShell() {
  const initial = MOCK_SESSION.name.slice(0, 1)

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      {/* Full-width top header (Toss layout) */}
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border bg-surface px-5">
        <Link
          to="/inbox"
          className="flex w-[var(--nav-width)] shrink-0 items-baseline gap-1.5"
        >
          <span className="text-lg font-bold tracking-tight text-text">Brit</span>
          <span className="text-caption text-text-tertiary">Admin</span>
        </Link>

        <HeaderMetrics />

        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-label text-text-secondary lg:inline">
            {MOCK_SESSION.role}
          </span>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-text-body sm:inline">
              {MOCK_SESSION.name}
            </span>
            <span
              className="inline-flex size-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
              aria-hidden
            >
              {initial}
            </span>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[var(--nav-width)] shrink-0 flex-col border-r border-border bg-bg-sidebar">
          <nav className="flex flex-1 flex-col gap-5 overflow-y-auto p-3 pt-4">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-1.5 px-3 text-caption font-medium text-text-secondary">
                  {group.label}
                </p>
                <div className="flex flex-col gap-0.5">
                  {group.items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-ds-sm px-3 py-2 text-sm transition-colors',
                          isActive
                            ? 'bg-brand-soft font-semibold text-brand'
                            : 'font-normal text-text-secondary hover:bg-surface hover:text-text',
                        )
                      }
                    >
                      <Icon size={16} strokeWidth={1.75} />
                      {label}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <main className="min-h-0 min-w-0 flex-1 overflow-auto bg-surface">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
