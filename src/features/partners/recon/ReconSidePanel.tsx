import {
  Amount,
  Badge,
  Button,
  CompareList,
  DefinitionList,
  FormStack,
  OutcomeNotice,
  PanelLoadState,
  PanelSection,
  SidePanel,
  Textarea,
  useToast,
} from '@/design-system'
import {
  partnerExchangeStatusLabel,
  reconLabels,
  reconPriorityLabel,
  reconPriorityTone,
} from '@/features/partners/lib/partnersCopy'
import {
  externalCompare,
  externalResultLabel,
  isReconSettled,
  reconAttemptResultLabel,
  reconAttemptTypeLabel,
  reconGuidance,
  reconJobStatusLabel,
  reconNoteActionLabel,
} from '@/features/partners/lib/reconDisplay'
import {
  ReconActionForm,
  type ReconAction,
} from '@/features/partners/recon/ReconActionForm'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type { ActionFrame } from '@/shared/lib/actionFrame'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  ReconciliationDetail,
  ReconciliationQueueItem,
} from '@/shared/types/partner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

const RECENT_COUNT = 3

type Step = 'view' | ReconAction

const STEP_TITLE: Record<ReconAction, string> = {
  sync: reconLabels.actionSync,
  settle: reconLabels.actionSettle,
}

type Props = {
  partnerId: string
  exchangeId: string
  /** 목록 행 — 상세를 받기 전 머리말을 바로 그린다 */
  row?: ReconciliationQueueItem
  onClose: () => void
  /** 업체 결과로 확정한 뒤 — 목록은 다음 건을 연다 */
  onSettled: () => void
}

/**
 * 업체 결과 확인 목록 옆 넓은 패널 (docs/list-side-panel-design.md §3 결과 확인).
 * 보기(Brit ↔ 업체 대조·최근 시도·메모) → 다시 조회 / 확정 단계 → 확인 창.
 * 전체 시도 이력·알림 재전송은 ↗ 상세 화면.
 */
export function ReconSidePanel({
  partnerId,
  exchangeId,
  row,
  onClose,
  onSettled,
}: Props) {
  const queryClient = useQueryClient()
  const [step, setStep] = useState<Step>('view')

  const detailKey = ['partner-recon-detail', partnerId, exchangeId]
  const query = useQuery({
    queryKey: detailKey,
    queryFn: () => partnersApi.getReconDetail(partnerId, exchangeId),
  })

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: detailKey }),
      queryClient.invalidateQueries({ queryKey: ['partner-reconciliations'] }),
      queryClient.invalidateQueries({ queryKey: ['partner-recon-metrics'] }),
      queryClient.invalidateQueries({ queryKey: ['work-queue'] }),
      queryClient.invalidateQueries({ queryKey: ['ops-summary'] }),
    ])
  }

  const detail = query.data
  const priority = row?.priority
  const frameProps = {
    label: '업체 결과 확인',
    eyebrow: `결과 확인 · ${detail?.partnerName ?? row?.partnerName ?? ''}`,
    title: detail?.exchangeNumber ?? row?.exchangeNumber ?? '불러오는 중이에요…',
    meta: priority ? (
      <Badge tone={reconPriorityTone[priority]}>
        우선 {reconPriorityLabel(priority)}
      </Badge>
    ) : null,
    onClose,
    expandTo: `/partners/${partnerId}/exchanges/${exchangeId}/recon`,
  }

  if (!detail) {
    return (
      <SidePanel {...frameProps}>
        <PanelLoadState
          error={query.isError ? query.error : null}
          errorTitle="전환 정보를 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </SidePanel>
    )
  }

  if (step !== 'view') {
    return (
      <ReconActionForm
        action={step}
        detail={detail}
        buttonSize="lg"
        onDone={refresh}
        onClose={() => {
          if (step === 'settle') onSettled()
          else setStep('view')
        }}
      >
        {(frame: ActionFrame) => (
          <>
            <SidePanel
              {...frameProps}
              onBack={() => setStep('view')}
              footer={frame.footer}
              footerHint={frame.footerHint}
            >
              <h3 className="mb-4 text-section font-bold text-text">
                {STEP_TITLE[step]}
              </h3>
              {frame.body}
            </SidePanel>
            {frame.dialogs}
          </>
        )}
      </ReconActionForm>
    )
  }

  const settled = isReconSettled(detail.status)

  let footer: ReactNode = null
  let footerHint: ReactNode = null
  if (settled) {
    footerHint = <span>이미 확정된 전환이에요.</span>
  } else {
    footer = (
      <>
        <Button variant="secondary" size="lg" onClick={() => setStep('sync')}>
          {reconLabels.actionSync}
        </Button>
        {detail.canSettle ? (
          <Button variant="weak" size="lg" onClick={() => setStep('settle')}>
            {reconLabels.actionSettle}
          </Button>
        ) : null}
      </>
    )
    footerHint = detail.canSettle ? null : (
      <span>업체 결과가 나와야 확정할 수 있어요.</span>
    )
  }

  return (
    <SidePanel {...frameProps} footer={footer} footerHint={footerHint}>
      <ReconView detail={detail} settled={settled} onNoteSaved={refresh} />
    </SidePanel>
  )
}

function ReconView({
  detail,
  settled,
  onNoteSaved,
}: {
  detail: ReconciliationDetail
  settled: boolean
  onNoteSaved: () => Promise<void>
}) {
  const attempts = [...detail.attempts]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, RECENT_COUNT)
  const notes = [...detail.notes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT_COUNT)
  const failedDeliveries = detail.deliveries.filter(
    (d) => d.status === 'FAILED',
  ).length

  return (
    <div className="flex flex-col gap-5">
      <Amount value={detail.amount} unit="Coin" size="display" />

      {settled ? (
        <OutcomeNotice
          tone="neutral"
          title="확정됨"
          items={[
            `Brit 처리 상태가 ${partnerExchangeStatusLabel(detail.status)}(으)로 확정됐어요.`,
          ]}
        />
      ) : (
        <OutcomeNotice
          tone={detail.externalResultStatus === 'SUCCEEDED' ? 'danger' : 'warning'}
          title="다음 조치"
          items={reconGuidance(detail.externalResultStatus)}
        />
      )}

      <PanelSection title="결과 대조">
        <CompareList
          submittedLabel="Brit"
          referenceLabel="업체"
          rows={[
            {
              label: '처리 상태',
              submitted: partnerExchangeStatusLabel(detail.status),
              reference: externalResultLabel(detail.externalResultStatus),
              result: settled ? 'match' : externalCompare(detail.externalResultStatus),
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
      </PanelSection>

      <PanelSection title="처리 정보">
        <DefinitionList
          dense
          columns={2}
          items={[
            { label: '외부 주문', value: detail.externalOrderId ?? '—' },
            {
              label: '자동 처리',
              value: detail.job
                ? `${reconJobStatusLabel(detail.job.status)} · ${detail.job.attemptCount}회`
                : '없음',
            },
            {
              label: '다음 자동 시도',
              value: detail.job ? formatDateTime(detail.job.nextRunAt) : '—',
            },
            {
              label: '알림 전송 실패',
              value: failedDeliveries ? `${failedDeliveries}건` : '없음',
            },
            {
              label: '실패 사유',
              value:
                detail.failureMessage ??
                (detail.failureCode ? '오류 코드만 있어요' : '—'),
            },
          ]}
        />
      </PanelSection>

      <PanelSection
        title={`최근 업체 호출 ${detail.attempts.length}회`}
        aside={detail.attempts.length > RECENT_COUNT ? '전체는 상세 ↗' : null}
      >
        {attempts.length === 0 ? (
          <p className="text-sm text-text-tertiary">{reconLabels.attemptsEmpty}</p>
        ) : (
          <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border">
            {attempts.map((a) => (
              <li
                key={a.id}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-3 py-2 text-sm"
              >
                <span className="text-text-secondary">
                  {formatDateTime(a.startedAt)} · {reconAttemptTypeLabel(a.attemptType)}
                </span>
                <span className="font-medium text-text">
                  {reconAttemptResultLabel(a.result)}
                </span>
                <span className="tabular-nums text-text-tertiary">
                  {a.httpStatus ?? '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </PanelSection>

      <PanelSection title="운영 메모">
        <NoteComposer detail={detail} onSaved={onNoteSaved} />
        {notes.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="rounded-ds-sm bg-bg-subtle px-3 py-2">
                <p className="mb-0.5 text-caption text-text-tertiary">
                  {reconNoteActionLabel(n.action)} · {formatDateTime(n.createdAt)}
                </p>
                <p className="whitespace-pre-wrap text-sm text-text-body">{n.note}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </PanelSection>
    </div>
  )
}

/** 메모는 위험 조치가 아니라 바로 저장한다 (감사 로그에는 남는다) */
function NoteComposer({
  detail,
  onSaved,
}: {
  detail: ReconciliationDetail
  onSaved: () => Promise<void>
}) {
  const toast = useToast()
  const [note, setNote] = useState('')
  const mutation = useMutation({
    mutationFn: () =>
      partnersApi.addOpsNote(detail.partnerId, detail.exchangeId, {
        note: note.trim(),
      }),
    onSuccess: async () => {
      toast.success(reconLabels.toastNote)
      setNote('')
      await onSaved()
    },
    onError: (err) => toast.error(formatApiError(err)),
  })

  return (
    <FormStack gap="2">
      <Textarea
        rows={2}
        value={note}
        placeholder={reconLabels.notePlaceholder}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex justify-end">
        <Button
          size="sm"
          variant="secondary"
          disabled={!note.trim() || mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? '저장 중…' : '메모 저장'}
        </Button>
      </div>
    </FormStack>
  )
}
