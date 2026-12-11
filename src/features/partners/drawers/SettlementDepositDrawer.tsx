import {
  AdminActionDrawer,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DefinitionList,
  EmptyState,
  FormField,
  FormStack,
  Input,
  LinkCell,
  OutcomeNotice,
  Select,
  Textarea,
  useToast,
} from '@/design-system'
import { SettlementEventList } from '@/features/partners/components/SettlementEventList'
import {
  settlementAllocationStatusLabel,
  settlementDepositMethodLabel,
  settlementDepositStatusLabel,
  settlementDepositStatusTone,
  usdtNetworkLabel,
} from '@/features/partners/lib/settlementCopy'
import {
  KRW_AMOUNT_PATTERN,
  SETTLEMENT_EVIDENCE_ACCEPT,
  evidenceError,
} from '@/features/partners/lib/settlementInput'
import { useOpenSettlementStatements } from '@/features/partners/lib/useOpenSettlementStatements'
import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { formatApiError } from '@/shared/api/types'
import { isSysAdmin } from '@/shared/auth/session'
import { toDateTimeInput } from '@/shared/lib/dateRange'
import { formatDateTime, formatWon } from '@/shared/lib/utils'
import type {
  PartnerSettlementAllocation,
  PartnerSettlementDepositDetail,
} from '@/shared/types/partnerSettlement'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

type Mode =
  | { kind: 'view' }
  | { kind: 'allocate' }
  | { kind: 'cancelAllocation'; allocation: PartnerSettlementAllocation }
  | { kind: 'cancelDeposit' }
  | { kind: 'refund' }

const VIEW: Mode = { kind: 'view' }

/** 새 탭에 연 증빙 object URL을 이만큼 뒤에 해제한다 */
const EVIDENCE_URL_TTL_MS = 60_000
/** 서버가 받는 증빙 형식과 같다 — 이 밖의 형식은 브라우저에서 열지 않는다 */
const EVIDENCE_VIEWABLE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
])

/** 입금 상세 — 증빙 · 배분 · 이력. 취소·반환은 SYS_ADMIN만 */
export function SettlementDepositDrawer({
  partnerId,
  depositId,
  onClose,
}: {
  partnerId: string
  depositId: string | null
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const canOverride = isSysAdmin()
  const [mode, setMode] = useState<Mode>(VIEW)
  const [reason, setReason] = useState('')
  const [statementId, setStatementId] = useState('')
  const [amount, setAmount] = useState('')
  const [refundedAt, setRefundedAt] = useState('')
  const [reference, setReference] = useState('')
  const [uploads, setUploads] = useState<File[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setMode(VIEW)
    setUploads([])
    setError('')
  }, [depositId])

  const startMode = (next: Mode) => {
    setMode(next)
    setReason('')
    setStatementId('')
    setAmount('')
    setRefundedAt(toDateTimeInput(new Date()))
    setReference('')
    setError('')
  }

  const depositQuery = useQuery({
    queryKey: [...partnerSettlementQueryKey(partnerId), 'deposit', depositId],
    queryFn: () => partnerSettlementsApi.getDeposit(partnerId, depositId ?? ''),
    enabled: Boolean(depositId),
  })
  const deposit = depositQuery.data

  const openStatementsQuery = useOpenSettlementStatements(
    partnerId,
    mode.kind === 'allocate',
  )
  const target = openStatementsQuery.data?.find((s) => s.id === statementId)

  /**
   * 비공개 증빙 — 인증 붙여 받아서 새 탭으로 연다. 팝업 차단을 피하려고 탭을 먼저 연다.
   */
  const openEvidence = async (fileId: string) => {
    if (!deposit) return
    const tab = window.open('', '_blank')
    try {
      const blob = await partnerSettlementsApi.downloadFile(
        partnerId,
        deposit.id,
        fileId,
      )
      // 응답 Content-Type을 믿지 않고, 허용한 증빙 형식만 그 형식으로 다시 감싸 연다
      const type = blob.type.split(';')[0].trim().toLowerCase()
      if (!EVIDENCE_VIEWABLE_TYPES.has(type)) {
        tab?.close()
        toast.error('열 수 없는 파일 형식이에요.')
        return
      }
      const objectUrl = URL.createObjectURL(new Blob([blob], { type }))
      if (tab) {
        tab.location.href = objectUrl
      } else {
        window.open(objectUrl, '_blank', 'noopener')
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), EVIDENCE_URL_TTL_MS)
    } catch (err) {
      tab?.close()
      toast.error(formatApiError(err))
    }
  }

  const refresh = async () => {
    await queryClient.invalidateQueries({
      queryKey: partnerSettlementQueryKey(partnerId),
    })
    await queryClient.invalidateQueries({
      queryKey: ['partner-dashboard', partnerId],
    })
  }

  const actionMutation = useMutation({
    mutationFn: async (): Promise<string> => {
      if (!deposit) throw new Error('입금을 불러오지 못했어요.')
      switch (mode.kind) {
        case 'allocate':
          await partnerSettlementsApi.allocate(partnerId, deposit.id, [
            { statementId, krwAmount: amount },
          ])
          return '입금을 배분했어요.'
        case 'cancelAllocation':
          await partnerSettlementsApi.cancelAllocation(
            partnerId,
            mode.allocation.id,
            reason.trim(),
          )
          return '배분을 취소했어요.'
        case 'cancelDeposit':
          await partnerSettlementsApi.cancelDeposit(partnerId, deposit.id, reason.trim())
          return '입금 확인을 취소했어요.'
        case 'refund':
          await partnerSettlementsApi.recordRefund(partnerId, deposit.id, {
            krwAmount: amount,
            refundedAt: new Date(refundedAt).toISOString(),
            reference: reference.trim() || undefined,
            reason: reason.trim(),
          })
          return '반환을 기록했어요.'
        case 'view':
          return ''
      }
    },
  })

  const uploadMutation = useMutation({
    mutationFn: () =>
      partnerSettlementsApi.attachFiles(partnerId, depositId ?? '', uploads),
  })

  const reasonOk = reason.trim().length >= 5
  const amountOk = KRW_AMOUNT_PATTERN.test(amount)
  const canContinue = (() => {
    if (!deposit || actionMutation.isPending) return false
    switch (mode.kind) {
      case 'allocate':
        return (
          Boolean(target) &&
          amountOk &&
          BigInt(amount) <= BigInt(target?.outstandingAmount ?? '0') &&
          BigInt(amount) <= BigInt(deposit.unallocatedKrwAmount)
        )
      case 'refund':
        return (
          amountOk &&
          BigInt(amount) <= BigInt(deposit.unallocatedKrwAmount) &&
          refundedAt.length > 0 &&
          reasonOk
        )
      case 'cancelAllocation':
      case 'cancelDeposit':
        return reasonOk
      case 'view':
        return false
    }
  })()

  const confirmCopy = confirmCopyOf(mode, deposit, amount)
  const isConfirmed = deposit?.status === 'CONFIRMED'
  const filesError = evidenceError(uploads)

  return (
    <>
      <AdminActionDrawer
        open={Boolean(depositId)}
        size="lg"
        title={deposit ? `입금 ${deposit.depositNumber}` : '입금'}
        onClose={onClose}
        footer={
          mode.kind === 'view' ? (
            <div className="flex flex-wrap justify-end gap-2">
              {isConfirmed && canOverride ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deposit.unallocatedKrwAmount === '0'}
                    onClick={() => startMode({ kind: 'refund' })}
                  >
                    반환 기록
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => startMode({ kind: 'cancelDeposit' })}
                  >
                    입금 확인 취소
                  </Button>
                </>
              ) : null}
              {isConfirmed ? (
                <Button
                  size="sm"
                  disabled={deposit.unallocatedKrwAmount === '0'}
                  onClick={() => startMode({ kind: 'allocate' })}
                >
                  배분
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setMode(VIEW)}>
                돌아가기
              </Button>
              <Button
                size="sm"
                variant={mode.kind === 'allocate' ? 'primary' : 'danger'}
                disabled={!canContinue}
                onClick={() => setConfirmOpen(true)}
              >
                계속
              </Button>
            </div>
          )
        }
      >
        {!deposit ? (
          <p className="text-sm text-text-secondary">
            {depositQuery.isError
              ? formatApiError(depositQuery.error)
              : '불러오는 중이에요…'}
          </p>
        ) : mode.kind === 'view' ? (
          <FormStack gap="4">
            <DepositSummary deposit={deposit} />
            {deposit.status === 'CANCELED' ? (
              <OutcomeNotice
                tone="warning"
                title="확인 취소된 입금이에요"
                items={[
                  `${formatDateTime(deposit.canceledAt)} · ${deposit.cancelReason ?? ''}`,
                  '배분은 모두 취소됐고, 기록은 그대로 남아 있어요.',
                ]}
              />
            ) : null}

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-text">배분</h3>
              <DataTable
                rows={deposit.allocations}
                rowKey={(row) => row.id}
                empty={<EmptyState title="아직 배분하지 않았어요" />}
                columns={[
                  {
                    key: 'statement',
                    header: '정산서',
                    render: (row) => (
                      <LinkCell to={`/partners/${partnerId}/settlements/${row.statementId}`}>
                        {row.statementNumber ?? '—'}
                      </LinkCell>
                    ),
                  },
                  {
                    key: 'amount',
                    header: '금액',
                    align: 'right',
                    render: (row) => formatWon(row.krwAmount),
                  },
                  {
                    key: 'status',
                    header: '상태',
                    render: (row) => (
                      <Badge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>
                        {settlementAllocationStatusLabel(row.status)}
                      </Badge>
                    ),
                  },
                  {
                    key: 'at',
                    header: '시각',
                    render: (row) => formatDateTime(row.createdAt),
                  },
                  {
                    key: 'actions',
                    header: '',
                    render: (row) =>
                      row.status === 'ACTIVE' && canOverride ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            startMode({ kind: 'cancelAllocation', allocation: row })
                          }
                        >
                          배분 취소
                        </Button>
                      ) : (
                        '—'
                      ),
                  },
                ]}
              />
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-text">증빙</h3>
              {deposit.files.length === 0 ? (
                <p className="text-sm text-text-secondary">첨부한 증빙이 없어요.</p>
              ) : (
                <ul className="space-y-1">
                  {deposit.files.map((file) => (
                    <li key={file.id} className="text-sm">
                      <button
                        type="button"
                        className="text-brand underline"
                        onClick={() => void openEvidence(file.id)}
                      >
                        {file.originalName}
                      </button>
                      <span className="ml-2 text-xs text-text-secondary">
                        {Math.ceil(file.sizeBytes / 1024).toLocaleString('ko-KR')}KB ·{' '}
                        {formatDateTime(file.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="file"
                  multiple
                  accept={SETTLEMENT_EVIDENCE_ACCEPT}
                  aria-label="증빙 추가"
                  className="max-w-xs"
                  onChange={(e) => setUploads(Array.from(e.target.files ?? []))}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={uploads.length === 0 || Boolean(filesError) || uploadMutation.isPending}
                  onClick={async () => {
                    try {
                      await uploadMutation.mutateAsync()
                      setUploads([])
                      await refresh()
                      toast.success('증빙을 올렸어요.')
                    } catch (err) {
                      toast.error(formatApiError(err))
                    }
                  }}
                >
                  올리기
                </Button>
              </div>
              {filesError ? <p className="text-xs text-danger">{filesError}</p> : null}
            </section>

            {deposit.refunds.length > 0 ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-text">반환 기록</h3>
                <ul className="space-y-1">
                  {deposit.refunds.map((refund) => (
                    <li key={refund.id} className="text-sm">
                      <span className="font-medium text-text">
                        {formatWon(refund.krwAmount)}
                      </span>
                      <span className="ml-2 text-xs text-text-secondary">
                        {formatDateTime(refund.refundedAt)}
                        {refund.reference ? ` · ${refund.reference}` : ''} ·{' '}
                        {refund.reason}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-text">이력</h3>
              <SettlementEventList events={deposit.events} />
            </section>
          </FormStack>
        ) : (
          <FormStack gap="4">
            {mode.kind === 'allocate' ? (
              <>
                <FormField label="정산서">
                  <Select
                    value={statementId}
                    onChange={(e) => {
                      setStatementId(e.target.value)
                      const picked = openStatementsQuery.data?.find(
                        (s) => s.id === e.target.value,
                      )
                      if (picked) {
                        const max =
                          BigInt(picked.outstandingAmount) <
                          BigInt(deposit.unallocatedKrwAmount)
                            ? picked.outstandingAmount
                            : deposit.unallocatedKrwAmount
                        setAmount(max)
                      }
                    }}
                  >
                    <option value="">고르기</option>
                    {(openStatementsQuery.data ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.statementNumber} · 남은 {formatWon(s.outstandingAmount)}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField
                  label="배분 금액 (원)"
                  hint={`이 입금에서 배분할 수 있는 금액: ${formatWon(deposit.unallocatedKrwAmount)}`}
                >
                  <Input
                    value={amount}
                    inputMode="numeric"
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </FormField>
              </>
            ) : null}
            {mode.kind === 'refund' ? (
              <>
                <OutcomeNotice
                  items={[
                    '실제로 업체에 돌려준 돈을 기록해요. 미배분 금액 안에서만 기록할 수 있어요.',
                    '입금 확인 취소와는 달라요. 입금 기록과 배분은 그대로예요.',
                  ]}
                />
                <FormField
                  label="반환 금액 (원)"
                  hint={`미배분 금액: ${formatWon(deposit.unallocatedKrwAmount)}`}
                >
                  <Input
                    value={amount}
                    inputMode="numeric"
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </FormField>
                <FormField label="반환 시각">
                  <Input
                    type="datetime-local"
                    value={refundedAt}
                    onChange={(e) => setRefundedAt(e.target.value)}
                  />
                </FormField>
                <FormField label="반환 송금 식별값 (선택)" hint="TXID·은행 거래번호 등">
                  <Input value={reference} onChange={(e) => setReference(e.target.value)} />
                </FormField>
              </>
            ) : null}
            {mode.kind === 'cancelAllocation' || mode.kind === 'cancelDeposit' ? (
              <OutcomeNotice tone="warning" items={confirmCopy.outcomes} />
            ) : null}
            {mode.kind !== 'allocate' ? (
              <FormField
                label="사유"
                hint="감사 로그와 정산 이력에 남아요."
                error={
                  reason.length > 0 && !reasonOk
                    ? '사유는 5자 이상 입력해 주세요.'
                    : undefined
                }
              >
                <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
              </FormField>
            ) : null}
            {error ? (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </FormStack>
        )}
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title={confirmCopy.title}
        outcomes={confirmCopy.outcomes}
        confirmLabel={confirmCopy.confirmLabel}
        danger={mode.kind !== 'allocate'}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            const message = await actionMutation.mutateAsync()
            await refresh()
            setConfirmOpen(false)
            setMode(VIEW)
            toast.success(message)
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}

function DepositSummary({ deposit }: { deposit: PartnerSettlementDepositDetail }) {
  const common = [
    {
      label: '상태',
      value: (
        <Badge tone={settlementDepositStatusTone(deposit.status)}>
          {settlementDepositStatusLabel(deposit.status)}
        </Badge>
      ),
    },
    { label: '수단', value: settlementDepositMethodLabel(deposit.method) },
    { label: '입금 시각', value: formatDateTime(deposit.depositedAt) },
    { label: '원화 인정액', value: formatWon(deposit.krwAmount) },
    { label: '배분', value: formatWon(deposit.allocatedKrwAmount) },
    { label: '반환', value: formatWon(deposit.refundedKrwAmount) },
    { label: '미배분', value: formatWon(deposit.unallocatedKrwAmount) },
  ]
  const usdt =
    deposit.method === 'USDT'
      ? [
          { label: '네트워크', value: usdtNetworkLabel(deposit.network) },
          {
            label: 'TXID',
            value: <span className="break-all font-mono text-xs">{deposit.txHash}</span>,
          },
          { label: '이벤트 번호', value: String(deposit.eventIndex ?? 0) },
          { label: 'USDT 수량', value: deposit.assetAmount ?? '—' },
          { label: '환율', value: deposit.exchangeRate ? `${deposit.exchangeRate}원` : '—' },
          {
            label: '보낸 주소',
            value: <span className="break-all font-mono text-xs">{deposit.fromAddress}</span>,
          },
          {
            label: '받은 주소',
            value: <span className="break-all font-mono text-xs">{deposit.toAddress}</span>,
          },
        ]
      : [
          { label: '입금자명', value: deposit.depositorName ?? '—' },
          { label: '은행 거래번호', value: deposit.bankTransactionId ?? '—' },
        ]
  return (
    <DefinitionList
      dense
      columns={2}
      items={[
        ...common,
        ...usdt,
        { label: '메모', value: deposit.memo ?? '—' },
        { label: '등록', value: formatDateTime(deposit.createdAt) },
      ]}
    />
  )
}

function confirmCopyOf(
  mode: Mode,
  deposit: PartnerSettlementDepositDetail | undefined,
  amount: string,
): { title: string; confirmLabel: string; outcomes: string[] } {
  switch (mode.kind) {
    case 'allocate':
      return {
        title: '입금을 배분할까요?',
        confirmLabel: '배분',
        outcomes: [
          `${formatWon(amount)}을 정산서에 배분하고 정산서 상태를 다시 계산해요.`,
          '정산서를 다 채우면 「정산 완료」가 되고 그 수수료는 정산됨으로 바뀌어요.',
        ],
      }
    case 'cancelAllocation':
      return {
        title: '배분을 취소할까요?',
        confirmLabel: '배분 취소',
        outcomes: [
          `정산서 ${mode.allocation.statementNumber ?? ''}에서 ${formatWon(mode.allocation.krwAmount)}이 빠지고 상태를 다시 계산해요.`,
          '정산 완료였다면 일부 입금·입금 대기로 돌아가고, 수수료도 미정산으로 돌아가요.',
          '빠진 금액은 이 입금의 미배분으로 돌아와요. 배분 기록은 취소 상태로 남아요.',
        ],
      }
    case 'cancelDeposit':
      return {
        title: '입금 확인을 취소할까요?',
        confirmLabel: '입금 확인 취소',
        outcomes: [
          `이 입금의 유효한 배분 ${deposit?.allocations.filter((a) => a.status === 'ACTIVE').length ?? 0}건을 모두 취소하고 정산서를 다시 계산해요.`,
          '시스템 기록만 바꿔요. 실제 돈을 돌려준 거라면 「반환 기록」을 쓰세요.',
          '입금 기록은 지워지지 않고 「확인 취소」로 남아요. 같은 TXID는 다시 등록할 수 있어요.',
        ],
      }
    case 'refund':
      return {
        title: '반환을 기록할까요?',
        confirmLabel: '반환 기록',
        outcomes: [
          `미배분 금액에서 ${formatWon(amount)}을 반환으로 기록해요.`,
          '되돌릴 수 없어요. 금액을 한 번 더 확인해 주세요.',
        ],
      }
    case 'view':
      return { title: '', confirmLabel: '확인', outcomes: [] }
  }
}
