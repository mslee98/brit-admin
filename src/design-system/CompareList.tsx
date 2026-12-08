import { Badge } from './Badge'
import { cn } from '@/shared/lib/utils'
import type { ReactNode } from 'react'

export type CompareResult = 'match' | 'mismatch' | 'unknown'

export type CompareRow = {
  label: string
  /** 신청·입력된 값 */
  submitted: ReactNode
  /** 기준 값(회원 실명·통장 입금 등) */
  reference: ReactNode
  /** 생략하면 결과 배지를 그리지 않는다 */
  result?: CompareResult
}

type Props = {
  rows: CompareRow[]
  submittedLabel?: string
  referenceLabel?: string
  className?: string
}

const RESULT_BADGE: Record<CompareResult, { tone: 'success' | 'danger' | 'neutral'; label: string }> = {
  match: { tone: 'success', label: '일치' },
  mismatch: { tone: 'danger', label: '불일치' },
  unknown: { tone: 'neutral', label: '확인 필요' },
}

/**
 * 판정형 업무의 근거 표 — 신청 값과 기준 값을 나란히 두고 일치 여부를 먼저 보여준다.
 * 관리자가 눈으로 비교하게 두지 않는다.
 */
export function CompareList({
  rows,
  submittedLabel = '신청',
  referenceLabel = '기준',
  className,
}: Props) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[var(--radius-md)] border border-border',
        className,
      )}
    >
      <div className="grid grid-cols-[120px_1fr_1fr_88px] gap-3 bg-bg-subtle px-4 py-2.5 text-label font-medium text-text-secondary">
        <span>항목</span>
        <span>{submittedLabel}</span>
        <span>{referenceLabel}</span>
        <span className="text-right">결과</span>
      </div>
      {rows.map((row) => {
        const badge = row.result ? RESULT_BADGE[row.result] : null
        return (
          <div
            key={row.label}
            className={cn(
              'grid grid-cols-[120px_1fr_1fr_88px] items-center gap-3 border-t border-border px-4 py-3 text-sm',
              row.result === 'mismatch' && 'bg-danger-soft',
            )}
          >
            <span className="text-text-secondary">{row.label}</span>
            <span className="min-w-0 break-words font-medium text-text">
              {row.submitted}
            </span>
            <span className="min-w-0 break-words text-text-body">
              {row.reference}
            </span>
            <span className="text-right">
              {badge ? <Badge tone={badge.tone}>{badge.label}</Badge> : null}
            </span>
          </div>
        )
      })}
    </div>
  )
}
