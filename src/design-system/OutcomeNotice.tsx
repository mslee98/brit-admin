import { cn } from '@/shared/lib/utils'

type Tone = 'neutral' | 'warning' | 'danger'

const toneClass: Record<Tone, string> = {
  neutral: 'border-border bg-bg',
  warning: 'border-warning bg-warning-soft',
  danger: 'border-danger bg-danger-soft',
}

/**
 * Drawer/Confirm 본문용 결과 안내.
 * "이 조치를 하면" 불릿으로 영향·되돌리기 경로를 보여 준다.
 */
export function OutcomeNotice({
  title = '이 조치를 하면',
  items,
  tone = 'neutral',
  className,
}: {
  title?: string
  items: string[]
  tone?: Tone
  className?: string
}) {
  if (items.length === 0) return null

  return (
    <section
      className={cn(
        'rounded-ds-sm border px-3 py-2.5',
        toneClass[tone],
        className,
      )}
    >
      <h3 className="text-sm font-medium text-text-secondary">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-text-body">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}
