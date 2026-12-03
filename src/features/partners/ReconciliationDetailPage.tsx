import {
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
  reconLabels,
  reconPriorityLabel,
  reconPriorityTone,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { ApiError, formatApiError } from '@/shared/api/types'
import { canManagePartners } from '@/shared/auth/session'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { ReconPriority } from '@/shared/types/partner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

function priorityOf(status: string, external: string): ReconPriority {
  if (external === 'SUCCEEDED' && status !== 'COMPLETED') return 'HIGH'
  if (status === 'RECONCILIATION_REQUIRED') return 'MEDIUM'
  return 'LOW'
}

export function ReconciliationDetailPage() {
  const { partnerId = '', exchangeId = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const canManage = canManagePartners()
  const [note, setNote] = useState('')
  const [actionReason, setActionReason] = useState('')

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

  const syncMutation = useMutation({
    mutationFn: () =>
      partnersApi.syncExchange(partnerId, exchangeId, {
        reason: actionReason.trim() || undefined,
      }),
    onSuccess: async () => {
      toast.success(reconLabels.toastSync)
      setActionReason('')
      await invalidate()
    },
    onError: (err) => toast.error(formatApiError(err)),
  })

  const settleMutation = useMutation({
    mutationFn: () =>
      partnersApi.settleExchange(partnerId, exchangeId, {
        reason: actionReason.trim() || undefined,
      }),
    onSuccess: async () => {
      toast.success(reconLabels.toastSettle)
      setActionReason('')
      await invalidate()
    },
    onError: (err) => toast.error(formatApiError(err)),
  })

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
      partnersApi.retryWebhook(partnerId, deliveryId, {
        reason: actionReason.trim() || undefined,
      }),
    onSuccess: async () => {
      toast.success(reconLabels.toastRetry)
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
        <BackLink to="/partners/reconciliations">
          {reconLabels.backToQueue}
        </BackLink>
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

  const busy =
    syncMutation.isPending ||
    settleMutation.isPending ||
    noteMutation.isPending ||
    retryMutation.isPending

  return (
    <div className="space-y-8 p-[var(--space-page)]">
      <div>
        <BackLink to="/partners/reconciliations">
          {reconLabels.backToQueue}
        </BackLink>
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
                { label: reconLabels.colStatus, value: detail.status },
                {
                  label: reconLabels.colExternal,
                  value: detail.externalResultStatus,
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
                  value: detail.intentStatus ?? '—',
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
            <FormStack>
              <Textarea
                placeholder={reconLabels.reasonPlaceholder}
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                rows={2}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => syncMutation.mutate()}
                >
                  {reconLabels.actionSync}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy || !detail.canSettle}
                  onClick={() => settleMutation.mutate()}
                >
                  {reconLabels.actionSettle}
                </Button>
              </div>
              {!detail.canSettle ? (
                <p className="text-sm text-text-secondary">
                  {reconLabels.settleDisabledHint}
                </p>
              ) : null}
            </FormStack>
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
                  render: (row) => row.attemptType,
                },
                {
                  key: 'result',
                  header: reconLabels.attemptResult,
                  render: (row) => row.result,
                },
                {
                  key: 'partner',
                  header: reconLabels.attemptPartnerStatus,
                  render: (row) => row.partnerStatus ?? '—',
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
                  { label: 'Type', value: detail.job.jobType },
                  { label: reconLabels.colStatus, value: detail.job.status },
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
                    value: detail.job.lastErrorCode ?? '—',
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
                  render: (row) => row.status,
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
                      <Badge tone="neutral">{n.action}</Badge>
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
        </>
      )}
    </div>
  )
}
