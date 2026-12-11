import {
  AdminActionDrawer,
  BackLink,
  Badge,
  Button,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  FormStack,
  PageHeader,
  Section,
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
  externalResultLabel,
  isReconSettled,
  reconAttemptResultLabel,
  reconAttemptTypeLabel,
  reconDeliveryStatusLabel,
  reconIntentStatusLabel,
  reconJobErrorLabel,
  reconJobStatusLabel,
  reconNoteActionLabel,
} from '@/features/partners/lib/reconDisplay'
import {
  ReconActionForm,
  type ReconAction,
} from '@/features/partners/recon/ReconActionForm'
import { useOpenInstance } from '@/shared/lib/actionFrame'
import { partnersApi } from '@/shared/api/partners'
import { ApiError, formatApiError } from '@/shared/api/types'
import { canManagePartners } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { ReconPriority } from '@/shared/types/partner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { safeReturnPath } from '@/features/workbench/returnPath'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

function priorityOf(status: string, external: string): ReconPriority {
  if (external === 'SUCCEEDED' && status !== 'COMPLETED') return 'HIGH'
  if (status === 'RECONCILIATION_REQUIRED') return 'MEDIUM'
  return 'LOW'
}

export function ReconciliationDetailPage() {
  const { partnerId = '', exchangeId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = safeReturnPath(searchParams.get('return'))
  const backTo = returnTo ?? '/partners/reconciliations'
  const backLabel = returnTo ? '← 워크벤치로 돌아가기' : reconLabels.backToQueue
  const toast = useToast()
  const queryClient = useQueryClient()
  const canManage = canManagePartners()
  const [note, setNote] = useState('')
  const [action, setAction] = useState<ReconAction>('sync')
  const [actionOpen, setActionOpen] = useState(false)
  const actionInstance = useOpenInstance(actionOpen)
  const openAction = (next: ReconAction) => {
    setAction(next)
    setActionOpen(true)
  }

  const detailQuery = useQuery({
    queryKey: ['partner-recon-detail', partnerId, exchangeId],
    queryFn: () => partnersApi.getReconDetail(partnerId, exchangeId),
    enabled: canManage && Boolean(partnerId && exchangeId),
  })

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ['partner-recon-detail', partnerId, exchangeId],
    })
    await queryClient.invalidateQueries({
      queryKey: ['partner-reconciliations'],
    })
    await queryClient.invalidateQueries({
      queryKey: ['partner-recon-metrics'],
    })
  }

  const noteMutation = useMutation({
    mutationFn: () =>
      partnersApi.addOpsNote(partnerId, exchangeId, { note: note.trim() }),
    onSuccess: async () => {
      toast.success(reconLabels.toastNote)
      setNote('')
      await invalidate()
    },
    onError: (err) => toast.error(formatApiError(err)),
  })

  const retryMutation = useMutation({
    mutationFn: (deliveryId: string) =>
      partnersApi.retryWebhook(partnerId, deliveryId, {}),
    onSuccess: async (result) => {
      // 서버가 현재 알림 URL로 목적지를 다시 잡는다. 어디로 보내는지 함께 보여 준다.
      toast.success(
        result.previousDestinationUrl
          ? `${reconLabels.toastRetry} 바뀐 알림 주소(${result.destinationUrl})로 보내요.`
          : `${reconLabels.toastRetry} 보낼 주소: ${result.destinationUrl}`,
      )
      await invalidate()
    },
    onError: (err) => toast.error(formatApiError(err)),
  })

  const detail = detailQuery.data
  const priority = useMemo(
    () =>
      detail
        ? priorityOf(detail.status, detail.externalResultStatus)
        : 'LOW',
    [detail],
  )

  if (!canManage) {
    return (
      <div className="p-[var(--space-page)]">
        <PageHeader title={reconLabels.detailTitle} />
        <EmptyState
          title={reconLabels.emptyNoPermissionTitle}
          description={reconLabels.emptyNoPermissionDescription}
          actionLabel="목록으로"
          onAction={() => navigate('/partners/reconciliations')}
        />
      </div>
    )
  }

  if (detailQuery.isError) {
    const message =
      detailQuery.error instanceof ApiError
        ? detailQuery.error.message
        : reconLabels.emptyNotFoundDescription
    return (
      <div className="p-[var(--space-page)]">
        <BackLink to={backTo}>{backLabel}</BackLink>
        <PageHeader title={reconLabels.detailTitle} />
        <EmptyState
          title={reconLabels.emptyNotFoundTitle}
          description={message}
          actionLabel={reconLabels.backToQueue}
          onAction={() => navigate('/partners/reconciliations')}
        />
      </div>
    )
  }

  const busy = noteMutation.isPending || retryMutation.isPending
  const settled = isReconSettled(detail?.status)

  return (
    <div className="space-y-8 p-[var(--space-page)]">
      <div>
        <BackLink to={backTo}>{backLabel}</BackLink>
        <PageHeader
          title={detail?.exchangeNumber ?? reconLabels.detailTitle}
          description={detail?.partnerName}
          actions={
            detail ? (
              <Badge tone={reconPriorityTone[priority]}>
                {reconPriorityLabel(priority)}
              </Badge>
            ) : null
          }
        />
        <DataNotice>{reconLabels.detailNotice}</DataNotice>
      </div>

      {!detail ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <>
          <Section title={reconLabels.sectionSummary}>
            <DefinitionList
              columns={2}
              items={[
                {
                  label: reconLabels.colStatus,
                  value: partnerExchangeStatusLabel(detail.status),
                },
                {
                  label: reconLabels.colExternal,
                  value: externalResultLabel(detail.externalResultStatus),
                },
                {
                  label: reconLabels.colAmount,
                  value: formatCoinAmount(detail.amount),
                },
                {
                  label: reconLabels.remainingLocked,
                  value: formatCoinAmount(detail.remainingLockedAmount),
                },
                {
                  label: reconLabels.partnerTxn,
                  value: detail.partnerTransactionId ?? '—',
                },
                {
                  label: reconLabels.externalOrder,
                  value: detail.externalOrderId ?? '—',
                },
                {
                  label: reconLabels.intentStatus,
                  value: reconIntentStatusLabel(detail.intentStatus),
                },
                {
                  label: reconLabels.failure,
                  value:
                    detail.failureCode || detail.failureMessage
                      ? `${detail.failureCode ?? ''} ${detail.failureMessage ?? ''}`.trim()
                      : '—',
                },
              ]}
            />
          </Section>

          <Section title={reconLabels.sectionActions}>
            {settled ? (
              <p className="text-sm text-text-secondary">
                이미 확정된 전환이에요.
              </p>
            ) : (
              <FormStack>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openAction('sync')}
                  >
                    {reconLabels.actionSync}
                  </Button>
                  {detail.canSettle ? (
                    <Button
                      size="sm"
                      variant="weak"
                      onClick={() => openAction('settle')}
                    >
                      {reconLabels.actionSettle}
                    </Button>
                  ) : null}
                </div>
                {!detail.canSettle ? (
                  <p className="text-sm text-text-secondary">
                    {reconLabels.settleDisabledHint}
                  </p>
                ) : null}
              </FormStack>
            )}
          </Section>

          <Section title={reconLabels.sectionAttempts}>
            <DataTable
              rows={detail.attempts}
              rowKey={(row) => row.id}
              empty={
                <p className="px-4 py-8 text-center text-sm text-text-secondary">
                  {reconLabels.attemptsEmpty}
                </p>
              }
              columns={[
                {
                  key: 'no',
                  header: '#',
                  render: (row) => row.attemptNo,
                },
                {
                  key: 'type',
                  header: reconLabels.attemptType,
                  render: (row) => reconAttemptTypeLabel(row.attemptType),
                },
                {
                  key: 'result',
                  header: reconLabels.attemptResult,
                  render: (row) => reconAttemptResultLabel(row.result),
                },
                {
                  key: 'partner',
                  header: reconLabels.attemptPartnerStatus,
                  render: (row) =>
                    row.partnerStatus ? externalResultLabel(row.partnerStatus) : '—',
                },
                {
                  // 요약의 업체 거래 ID와 다르면 증빙 불일치로 결과 확인에 넘어온 것이다
                  key: 'partnerTx',
                  header: reconLabels.attemptPartnerTransactionId,
                  render: (row) => row.partnerTransactionId ?? '—',
                },
                {
                  key: 'http',
                  header: 'HTTP',
                  render: (row) => row.httpStatus ?? '—',
                },
                {
                  key: 'started',
                  header: reconLabels.attemptStarted,
                  render: (row) => formatDateTime(row.startedAt),
                },
              ]}
            />
          </Section>

          <Section title={reconLabels.sectionJob}>
            {detail.job ? (
              <DefinitionList
                items={[
                                    {
                    label: reconLabels.colStatus,
                    value: reconJobStatusLabel(detail.job.status),
                  },
                  {
                    label: reconLabels.jobAttempts,
                    value: String(detail.job.attemptCount),
                  },
                  {
                    label: reconLabels.jobNextRun,
                    value: formatDateTime(detail.job.nextRunAt),
                  },
                  {
                    label: reconLabels.jobError,
                    value: reconJobErrorLabel(detail.job.lastErrorCode),
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-text-secondary">{reconLabels.jobEmpty}</p>
            )}
          </Section>

          <Section title={reconLabels.sectionDeliveries}>
            <DataTable
              rows={detail.deliveries}
              rowKey={(row) => row.id}
              empty={
                <p className="px-4 py-8 text-center text-sm text-text-secondary">
                  {reconLabels.deliveriesEmpty}
                </p>
              }
              columns={[
                {
                  key: 'status',
                  header: reconLabels.colStatus,
                  render: (row) => reconDeliveryStatusLabel(row.status),
                },
                {
                  key: 'url',
                  header: reconLabels.deliveryUrl,
                  render: (row) => (
                    <span className="break-all font-mono text-xs">
                      {row.destinationUrl}
                    </span>
                  ),
                },
                {
                  key: 'attempts',
                  header: reconLabels.jobAttempts,
                  align: 'right',
                  render: (row) => row.attemptCount,
                },
                {
                  key: 'error',
                  header: reconLabels.jobError,
                  render: (row) => row.lastError ?? '—',
                },
                {
                  key: 'actions',
                  header: reconLabels.colActions,
                  render: (row) => (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy || row.status === 'PENDING'}
                      onClick={(e) => {
                        e.stopPropagation()
                        retryMutation.mutate(row.id)
                      }}
                    >
                      {reconLabels.actionRetryWebhook}
                    </Button>
                  ),
                },
              ]}
            />
          </Section>

          <Section title={reconLabels.sectionNotes}>
            <FormStack>
              <Textarea
                placeholder={reconLabels.notePlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
              <div>
                <Button
                  size="sm"
                  disabled={busy || !note.trim()}
                  onClick={() => noteMutation.mutate()}
                >
                  {reconLabels.actionAddNote}
                </Button>
              </div>
            </FormStack>
            <div className="mt-4 space-y-3">
              {detail.notes.length === 0 ? (
                <p className="text-sm text-text-secondary">
                  {reconLabels.notesEmpty}
                </p>
              ) : (
                detail.notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-ds-sm border border-border px-3 py-2"
                  >
                    <div className="mb-1 flex items-center gap-2 text-xs text-text-tertiary">
                      <Badge tone="neutral">
                        {reconNoteActionLabel(n.action)}
                      </Badge>
                      <span>{formatDateTime(n.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-text-body">
                      {n.note}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Section>
          <ReconActionForm
            key={actionInstance}
            action={action}
            detail={detail}
            onDone={invalidate}
            onClose={() => setActionOpen(false)}
          >
            {(frame) => (
              <>
                <AdminActionDrawer
                  open={actionOpen}
                  title={
                    action === 'settle'
                      ? reconLabels.actionSettle
                      : reconLabels.actionSync
                  }
                  description={`${detail.exchangeNumber} · ${detail.partnerName}`}
                  size="md"
                  onClose={frame.requestClose}
                  footer={
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={frame.requestClose}
                      >
                        취소
                      </Button>
                      {frame.footer}
                    </div>
                  }
                >
                  {frame.body}
                </AdminActionDrawer>
                {frame.dialogs}
              </>
            )}
          </ReconActionForm>
        </>
      )}
    </div>
  )
}
