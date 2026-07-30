import { notificationsApi } from '@/shared/api/notifications'
import { RelativeTime } from '@/design-system'
import { cn } from '@/shared/lib/utils'
import type { NotificationListItem } from '@/shared/types/notification'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

function resolveNotificationPath(item: NotificationListItem): string | null {
  if (item.event.referenceType === 'USER') {
    return `/users/approvals/${item.event.referenceId}`
  }
  return null
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const unreadQuery = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 30_000,
  })

  const listQuery = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => notificationsApi.list(1, 20),
    enabled: open,
  })

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  const count = unreadQuery.data?.count ?? 0
  const items = listQuery.data?.items ?? []

  async function onItemClick(item: NotificationListItem) {
    if (!item.isRead) {
      try {
        await markRead.mutateAsync(item.recipientNotificationId)
      } catch {
        // still navigate
      }
    }
    const path = resolveNotificationPath(item)
    setOpen(false)
    if (path) navigate(path)
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="relative inline-flex size-9 items-center justify-center rounded-ds-sm text-text-secondary hover:bg-bg hover:text-text"
        aria-label="알림"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={18} strokeWidth={1.75} />
        {count > 0 ? (
          <span className="absolute right-1 top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-ds border border-border bg-surface shadow-sm">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <p className="text-sm font-semibold text-text">알림</p>
            <button
              type="button"
              className="text-caption text-brand hover:underline disabled:opacity-50"
              disabled={count === 0 || markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              모두 읽음
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {listQuery.isLoading ? (
              <p className="px-3 py-6 text-center text-sm text-text-secondary">
                불러오는 중…
              </p>
            ) : items.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-text-secondary">
                알림이 없어요.
              </p>
            ) : (
              items.map((item) => (
                <button
                  key={item.recipientNotificationId}
                  type="button"
                  className={cn(
                    'flex w-full flex-col gap-0.5 border-b border-border px-3 py-2.5 text-left last:border-b-0 hover:bg-bg',
                    !item.isRead && 'bg-brand-soft/40',
                  )}
                  onClick={() => void onItemClick(item)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-text">
                      {item.event.title}
                    </p>
                    {!item.isRead ? (
                      <span className="mt-1 size-1.5 shrink-0 rounded-full bg-brand" />
                    ) : null}
                  </div>
                  <p className="line-clamp-2 text-caption text-text-secondary">
                    {item.event.message}
                  </p>
                  <RelativeTime
                    iso={item.event.occurredAt}
                    className="text-caption text-text-tertiary"
                  />
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
