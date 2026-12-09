import { SignalList, WidgetCard, type SignalItem } from '@/design-system'
import { SectionState } from '@/features/dashboard/components/SectionState'
import {
  formatSignalValue,
  signalLabel,
  signalThresholdText,
} from '@/features/dashboard/lib/dashboardCopy'
import { useMemberHealth } from '@/features/dashboard/lib/memberQueries'
import { useDashboardPeriodContext } from '@/features/dashboard/lib/period'
import type { MemberHealthSignal } from '@/shared/types/dashboard'

function fraction(signal: MemberHealthSignal): string | null {
  if (signal.numerator == null || signal.denominator == null) return null
  const fmt = (v: string) => Number(v).toLocaleString('ko-KR')
  return `${fmt(signal.numerator)} / ${fmt(signal.denominator)}`
}

function toSignal(signal: MemberHealthSignal): SignalItem {
  const detail = [signalThresholdText(signal), fraction(signal)]
    .filter(Boolean)
    .join(' · ')
  return {
    id: signal.id,
    level: signal.level,
    title: signalLabel(signal.id),
    value: formatSignalValue(signal),
    detail: detail || undefined,
  }
}

/** ③ 문제 신호 — 기준은 서버가 함께 준다 (바뀌어도 화면 수정 없음) */
export function MemberHealthSection() {
  const period = useDashboardPeriodContext()
  const health = useMemberHealth(period.params)
  return (
    <WidgetCard title="문제 신호" description="기준을 넘으면 주의·위험으로 올라와요" fill>
      <SectionState query={health} skeletonHeight={240}>
        {(data) => <SignalList items={data.signals.map(toSignal)} />}
      </SectionState>
    </WidgetCard>
  )
}
