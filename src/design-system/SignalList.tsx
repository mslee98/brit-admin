import { cn } from '@/shared/lib/utils'
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export type SignalLevel = 'OK' | 'INFO' | 'WARNING' | 'CRITICAL'

export type SignalItem = {
  id: string
  level: SignalLevel
  /** 신호 이름 */
  title: ReactNode
  /** 지금 값 ("64%", "1건") */
  value?: ReactNode
  /** 기준·분자/분모·대상 업체 같은 설명 */
  detail?: ReactNode
  /** [보기] — 상세·목록으로. 확정·처리 버튼은 두지 않는다 */
  to?: string
}

const ORDER: Record<SignalLevel, number> = {
  CRITICAL: 0,
  WARNING: 1,
  INFO: 2,
  OK: 3,
}

const LEVEL_STYLE: Record<
  SignalLevel,
  { icon: typeof AlertCircle; className: string; label: string }
> = {
  CRITICAL: { icon: AlertCircle, className: 'text-danger', label: '위험' },
  WARNING: { icon: AlertTriangle, className: 'text-warning-strong', label: '주의' },
  INFO: { icon: Info, className: 'text-brand', label: '알림' },
  OK: { icon: CheckCircle2, className: 'text-text-tertiary', label: '정상' },
}

/**
 * 문제 신호·감시 목록 — 위험 → 주의 → 알림 → 정상 순.
 * 정상은 회색으로 가라앉히고, 색만으로 말하지 않게 아이콘과 등급 글자를 함께 둔다.
 * `hideOk`면 정상 항목을 빼고, 남은 게 없으면 `allClearText` 한 줄.
 */
export function SignalList({
  items,
  hideOk = false,
  allClearText = '이상 없어요',
  viewLabel = '보기',
}: {
  items: SignalItem[]
  hideOk?: boolean
  allClearText?: string
  viewLabel?: string
}) {
  const visible = [...items]
    .filter((item) => !hideOk || item.level !== 'OK')
    .sort((a, b) => ORDER[a.level] - ORDER[b.level])

  if (visible.length === 0) {
    return (
      <p className="flex items-center gap-2 py-2 text-sm text-text-secondary">
        <CheckCircle2 size={16} className="text-success" aria-hidden />
        {allClearText}
      </p>
    )
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {visible.map((item) => {
        const style = LEVEL_STYLE[item.level]
        const Icon = style.icon
        const muted = item.level === 'OK'
        return (
          <li key={item.id} className="flex items-start gap-2.5 py-2.5">
            <Icon
              size={16}
              strokeWidth={2}
              className={cn('mt-0.5 shrink-0', style.className)}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="sr-only">{style.label}</span>
                <span
                  className={cn(
                    'text-sm',
                    muted ? 'text-text-secondary' : 'font-semibold text-text',
                  )}
                >
                  {item.title}
                </span>
                {item.value != null ? (
                  <span
                    className={cn(
                      'text-sm tabular-nums',
                      muted ? 'text-text-secondary' : 'font-semibold text-text',
                    )}
                  >
                    {item.value}
                  </span>
                ) : null}
              </div>
              {item.detail ? (
                <div className="mt-0.5 text-caption text-text-tertiary">
                  {item.detail}
                </div>
              ) : null}
            </div>
            {item.to ? (
              <Link
                to={item.to}
                className="shrink-0 text-label font-medium text-brand hover:underline"
              >
                {viewLabel}
              </Link>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
