import { Button } from '@/design-system'
import { HeaderMetrics } from '@/app/HeaderMetrics'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { RecentStackMenu } from '@/features/workbench/RecentStackMenu'
import { authApi } from '@/shared/api/auth'
import {
  canViewPartnerDashboard,
  getSessionUser,
  homePath,
  type SessionUser,
} from '@/shared/auth/session'
import { cn } from '@/shared/lib/utils'
import {
  ArrowLeftRight,
  Building2,
  ClipboardList,
  Coins,
  Handshake,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Scale,
  Store,
  SlidersHorizontal,
  Users,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** 권한이 있을 때만 보인다 (없으면 늘 보임) */
  visible?: (user: SessionUser | null) => boolean
}

type NavGroup = {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: '대시보드',
    items: [
      { to: '/dashboard/members', label: '회원', icon: LayoutDashboard },
      {
        to: '/dashboard/partners',
        label: '업체',
        icon: Store,
        visible: canViewPartnerDashboard,
      },
    ],
  },
  {
    label: '운영',
    items: [{ to: '/workbench', label: '워크벤치', icon: MessageSquare }],
  },
  {
    label: '사용자 관리',
    items: [
      { to: '/users', label: '사용자', icon: Users },
      { to: '/users/approvals', label: '가입 승인', icon: UserCheck },
      { to: '/users/bank-changes', label: '계좌 변경', icon: Landmark },
      { to: '/admins', label: '관리자', icon: ShieldCheck },
    ],
  },
  {
    label: '거래 운영',
    items: [
      { to: '/trades', label: '거래', icon: ArrowLeftRight },
      { to: '/orders', label: '주문', icon: ClipboardList },
      { to: '/coin-purchases', label: '충전', icon: Coins },
      { to: '/matching-policy', label: '매칭 정책', icon: SlidersHorizontal },
    ],
  },
  {
    label: '업체 운영',
    items: [
      { to: '/partners', label: '업체', icon: Handshake },
      { to: '/partners/reconciliations', label: '결과 확인', icon: Scale },
    ],
  },
  {
    label: '기준정보',
    items: [{ to: '/banks', label: '은행', icon: Building2 }],
  },
]

export function AppShell() {
  const navigate = useNavigate()
  const user = getSessionUser()
  const displayName = user?.nickname || user?.loginId || '관리자'
  const initial = displayName.slice(0, 1)
  const [loggingOut, setLoggingOut] = useState(false)
  const visibleGroups = navGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.visible || item.visible(user)),
  }))

  async function onLogout() {
    setLoggingOut(true)
    try {
      await authApi.logout()
    } finally {
      navigate('/login', { replace: true })
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border bg-surface px-5">
        <Link
          to={homePath(user)}
          className="flex w-[var(--nav-width)] shrink-0 items-baseline gap-1.5"
        >
          <span className="text-lg font-bold tracking-tight text-text">Brit</span>
          <span className="text-sm text-text-tertiary">Admin</span>
        </Link>

        <HeaderMetrics />

        <div className="flex shrink-0 items-center gap-2">
          <RecentStackMenu />
          <NotificationBell />
          <div className="flex items-center gap-2 pl-1">
            <span className="hidden text-sm text-text-body sm:inline">
              {user?.loginId ?? displayName}
            </span>
            <span
              className="inline-flex size-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
              aria-hidden
            >
              {initial}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
              disabled={loggingOut}
              onClick={() => void onLogout()}
            >
              로그아웃
            </Button>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[var(--nav-width)] shrink-0 flex-col border-r border-border bg-bg-sidebar">
          <nav className="flex flex-1 flex-col gap-5 overflow-y-auto p-3 pt-4">
            {visibleGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-1 px-3 text-caption font-medium text-text-tertiary">
                  {group.label}
                </p>
                <div className="flex flex-col gap-0.5">
                  {group.items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={
                        to === '/users' ||
                        to === '/admins' ||
                        to === '/partners'
                      }
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-ds-sm px-3 py-2 text-sm transition-colors',
                          // 선택은 배경 칠 없이 파란 글자·아이콘만 (조용한 내비)
                          isActive
                            ? 'font-semibold text-brand'
                            : 'font-normal text-text-body hover:bg-bg hover:text-text',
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
