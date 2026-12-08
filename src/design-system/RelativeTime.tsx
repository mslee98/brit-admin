import { cn } from '@/shared/lib/utils'

type Props = {
  iso: string
  /** 이 시간(분)을 넘으면 주의 색 */
  warnAfterMinutes?: number
  /** 이 시간(분)을 넘으면 위험 색 — SLA 초과 */
  overAfterMinutes?: number
  className?: string
}

function formatRelative(iso: string): { text: string; minutes: number } {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60_000),
  )
  if (minutes < 60) return { text: `${minutes}분`, minutes }
  const h = Math.floor(minutes / 60)
  if (h < 24) return { text: `${h}시간 ${minutes % 60}분`, minutes }
  const d = Math.floor(h / 24)
  return { text: `${d}일 ${h % 24}시간`, minutes }
}

export function RelativeTime({
  iso,
  warnAfterMinutes,
  overAfterMinutes,
  className,
}: Props) {
  const { text, minutes } = formatRelative(iso)
  const over =
    typeof overAfterMinutes === 'number' && minutes >= overAfterMinutes
  const warn =
    !over &&
    typeof warnAfterMinutes === 'number' &&
    minutes >= warnAfterMinutes

  return (
    <span
      className={cn(
        'tabular-nums',
        over
          ? 'font-semibold text-sla-over'
          : warn
            ? 'font-semibold text-sla-warn'
            : 'text-sla-ok',
        className,
      )}
    >
      {text}
    </span>
  )
}
