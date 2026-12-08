import {
  Badge,
  Button,
  DefinitionList,
  PanelSection,
  SidePanel,
} from '@/design-system'
import {
  POLICY_VALUE_FIELDS,
  policyChanges,
} from '@/features/p2p/lib/matchingPolicyDisplay'
import { formatDateTime } from '@/shared/lib/utils'
import type { MatchingPolicy } from '@/shared/types/p2p'
import { ArrowRight } from 'lucide-react'

type Props = {
  policy: MatchingPolicy
  /** 직전 버전. `undefined` = 아직 불러오는 중, `null` = 첫 버전 */
  previous: MatchingPolicy | null | undefined
  /** 직전 버전(다음 페이지 첫 건)을 불러오지 못함 */
  previousError?: boolean
  canWrite: boolean
  onClose: () => void
  /** 이 버전 값을 채워 새 버전 만들기 Drawer를 연다 */
  onCreateFrom: (base: MatchingPolicy) => void
}

/**
 * 매칭 정책 변경 이력 옆 패널 — 버전 값과 직전 버전 대비 바뀐 값.
 * 정책 행은 고치지 않으므로 작업은 '새 버전 만들기'(시스템 관리자) 하나뿐이다.
 */
export function MatchingPolicySidePanel({
  policy,
  previous,
  previousError = false,
  canWrite,
  onClose,
  onCreateFrom,
}: Props) {
  const changes = previous ? policyChanges(policy, previous) : []

  return (
    <SidePanel
      label="매칭 정책 버전"
      eyebrow="매칭 정책"
      title={`${formatDateTime(policy.effectiveFrom)} 적용`}
      meta={
        <Badge tone={policy.isActive ? 'success' : 'neutral'}>
          {policy.isActive ? '활성' : '이전'}
        </Badge>
      }
      onClose={onClose}
      footer={
        canWrite ? (
          <Button variant="weak" size="lg" onClick={() => onCreateFrom(policy)}>
            {policy.isActive ? '새 버전 만들기' : '이 값으로 새 버전 만들기'}
          </Button>
        ) : null
      }
      footerHint={
        canWrite ? null : <span>새 버전은 시스템 관리자만 만들 수 있어요.</span>
      }
    >
      <div className="flex flex-col gap-5">
        <PanelSection title="직전 버전 대비">
          {previousError ? (
            <p className="text-sm text-danger">직전 버전을 불러오지 못했어요.</p>
          ) : previous === undefined ? (
            <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
          ) : previous === null ? (
            <p className="text-sm text-text-secondary">첫 버전이에요.</p>
          ) : changes.length === 0 ? (
            <p className="text-sm text-text-secondary">
              값은 직전 버전과 같아요. 적용 시각·사유만 달라요.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {changes.map((change) => (
                <li
                  key={change.label}
                  className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center text-sm"
                >
                  <span className="text-text-secondary">{change.label}</span>
                  <span className="inline-flex flex-wrap items-center gap-1.5 tabular-nums">
                    <span className="text-text-tertiary">
                      {change.before}
                    </span>
                    <ArrowRight size={14} className="text-text-tertiary" aria-hidden />
                    <span className="font-semibold text-text">{change.after}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PanelSection>

        <PanelSection title="정책 값">
          <DefinitionList
            dense
            items={POLICY_VALUE_FIELDS.map((field) => ({
              label: field.label,
              value: field.format(policy),
            }))}
          />
        </PanelSection>

        <PanelSection title="기록">
          <DefinitionList
            dense
            items={[
              { label: '적용 시작', value: formatDateTime(policy.effectiveFrom) },
              { label: '만든 시각', value: formatDateTime(policy.createdAt) },
              { label: '만든 관리자', value: policy.createdByUserId ?? '—' },
              { label: '사유', value: policy.reason ?? '—' },
            ]}
          />
        </PanelSection>
      </div>
    </SidePanel>
  )
}
