import {
  ActionBar,
  Amount,
  Badge,
  CompareList,
  DefinitionList,
  OutcomeNotice,
  RelativeTime,
  TaskPanel,
} from '@/design-system'
import { partnerExchangeStatusLabel } from '@/features/partners/lib/partnersCopy'
import {
  externalCompare,
  externalResultLabel,
  reconGuidance,
} from '@/features/partners/lib/reconDisplay'
import {
  TaskGone,
  TaskLoading,
  TaskSection,
} from '@/features/workbench/tasks/TaskStates'
import { useTaskHref } from '@/features/workbench/tasks/useTaskHref'
import { WORKBENCH_SLA_MINUTES } from '@/features/workbench/workbenchTypes'
import type { WorkQueueItem } from '@/features/workbench/workQueueTypes'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import { formatDateTime } from '@/shared/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

type Props = {
  item: WorkQueueItem
  onClearSelection: () => void
}

/**
 * 업체 결과 확인 1건: 조사형이라 확정은 상세 화면에서 한다.
 * 여기서는 Brit ↔ 업체 결과가 어긋난 지점과 다음 조치만 요약한다.
 */
export function ReconTask({ item, onClearSelection }: Props) {
  const partnerId = item.partnerId ?? ''
  const exchangeId = item.exchangeId ?? item.referenceId

  const detailHref = useTaskHref(
    `/partners/${partnerId}/exchanges/${exchangeId}/recon`,
  )
  const query = useQuery({
    queryKey: ['partner-recon-detail', partnerId, exchangeId],
    queryFn: () => partnersApi.getReconDetail(partnerId, exchangeId),
    enabled: Boolean(partnerId),
  })

  if (!partnerId) {
    return (
      <TaskGone
        title="업체 정보를 찾지 못했어요"
        description="목록에서 다시 골라 주세요."
        onClearSelection={onClearSelection}
      />
    )
  }
  if (query.isLoading) return <TaskLoading />
  if (query.isError || !query.data) {
    return (
      <TaskGone
        title="전환 정보를 불러오지 못했어요"
        description={formatApiError(query.error)}
        onClearSelection={onClearSelection}
      />
    )
  }

  const detail = query.data
  const sla = WORKBENCH_SLA_MINUTES.recon
  const lastAttempt = detail.attempts[detail.attempts.length - 1]

  return (
    <TaskPanel
      eyebrow={`결과 확인 · ${detail.partnerName}`}
      title={detail.exchangeNumber}
      meta={
        <>
          {item.priority === 'HIGH' ? <Badge tone="danger">긴급</Badge> : null}
          <span className="text-sm text-text-tertiary">
            대기{' '}
            <RelativeTime
              iso={item.createdAt}
              warnAfterMinutes={sla.warn}
              overAfterMinutes={sla.over}
            />
          </span>
        </>
      }
      highlight={<Amount value={detail.amount} unit="Coin" size="display" />}
      actions={
        <ActionBar leading={<span>다시 조회·확정은 상세 화면에서 해요.</span>}>
          <Link
            to={detailHref}
            className="inline-flex h-[var(--control-h-lg)] items-center rounded-[var(--control-radius)] bg-brand-soft px-[var(--control-px-lg)] text-[length:var(--control-font-lg)] font-semibold text-brand hover:bg-brand-soft-hover"
          >
            상세에서 조사하기
          </Link>
        </ActionBar>
      }
    >
      <OutcomeNotice
        tone={detail.externalResultStatus === 'SUCCEEDED' ? 'danger' : 'warning'}
        title="다음 조치"
        items={reconGuidance(detail.externalResultStatus)}
      />

      <TaskSection title="결과 대조">
        <CompareList
          submittedLabel="Brit"
          referenceLabel="업체"
          rows={[
            {
              label: '처리 상태',
              submitted: partnerExchangeStatusLabel(detail.status),
              reference: externalResultLabel(detail.externalResultStatus),
              result: externalCompare(detail.externalResultStatus),
            },
            {
              label: '잠긴 Coin',
              submitted: <Amount value={detail.remainingLockedAmount} unit="Coin" />,
              reference: detail.partnerTransactionId
                ? `업체 거래 ${detail.partnerTransactionId}`
                : '업체 거래 번호 없음',
            },
          ]}
        />
      </TaskSection>

      <TaskSection title="최근 시도">
        <DefinitionList
          dense
          items={[
            { label: '시도 횟수', value: `${detail.attempts.length}회` },
            {
              label: '마지막 시도',
              value: lastAttempt ? formatDateTime(lastAttempt.startedAt) : '—',
            },
            {
              label: '실패 사유',
              value:
                detail.failureMessage ??
                lastAttempt?.errorMessage ??
                (detail.failureCode || lastAttempt?.errorCode ? '오류 코드만 있어요' : '—'),
            },
          ]}
        />
      </TaskSection>
    </TaskPanel>
  )
}
