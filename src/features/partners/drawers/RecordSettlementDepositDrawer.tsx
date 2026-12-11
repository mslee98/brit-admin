import {
  AdminActionDrawer,
  Button,
  CheckboxField,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  OutcomeNotice,
  Select,
  Textarea,
  useToast,
} from '@/design-system'
import { formatWon } from '@/features/dashboard/lib/format'
import {
  USDT_NETWORKS,
  settlementDepositMethodLabel,
  usdtNetworkLabel,
} from '@/features/partners/lib/settlementCopy'
import {
  EXCHANGE_RATE_PATTERN,
  KRW_AMOUNT_PATTERN,
  SETTLEMENT_EVIDENCE_ACCEPT,
  TX_HASH_PATTERN,
  USDT_AMOUNT_PATTERN,
  evidenceError,
  isNonNegativeInt,
  usdtToKrw,
} from '@/features/partners/lib/settlementInput'
import {
  partnerSettlementQueryKey,
  partnerSettlementsApi,
} from '@/shared/api/partnerSettlements'
import { formatApiError } from '@/shared/api/types'
import { toDateTimeInput } from '@/shared/lib/dateRange'
import type {
  PartnerSettlementDepositMethod,
  PartnerSettlementStatement,
  RecordPartnerSettlementDepositBody,
  UsdtNetwork,
} from '@/shared/types/partnerSettlement'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

type Allocation = { checked: boolean; amount: string }

/**
 * 입금 등록 — 관리자가 은행 내역·블록체인 탐색기에서 실제 입금을 확인한 뒤 기록한다.
 * 확정은 이 등록(서버 원장)이고, 배분은 같은 요청이나 나중에 입금 상세에서 한다.
 */
export function RecordSettlementDepositDrawer({
  open,
  partnerId,
  onClose,
  onRecorded,
}: {
  open: boolean
  partnerId: string
  onClose: () => void
  onRecorded: (depositId: string) => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const [method, setMethod] = useState<PartnerSettlementDepositMethod>('USDT')
  const [depositedAt, setDepositedAt] = useState('')
  const [network, setNetwork] = useState<UsdtNetwork>('TRON_TRC20')
  const [txHash, setTxHash] = useState('')
  const [eventIndex, setEventIndex] = useState('0')
  const [assetAmount, setAssetAmount] = useState('')
  const [exchangeRate, setExchangeRate] = useState('')
  const [fromAddress, setFromAddress] = useState('')
  const [toAddress, setToAddress] = useState('')
  const [depositorName, setDepositorName] = useState('')
  const [krwAmount, setKrwAmount] = useState('')
  const [bankTransactionId, setBankTransactionId] = useState('')
  const [memo, setMemo] = useState('')
  const [allocations, setAllocations] = useState<Record<string, Allocation>>({})
  const [files, setFiles] = useState<File[]>([])
  const [isVerified, setIsVerified] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    // 같은 입력을 두 번 눌러도 한 건만 남도록 Drawer를 열 때 한 번 정한다
    setIdempotencyKey(crypto.randomUUID())
    setMethod('USDT')
    setDepositedAt(toDateTimeInput(new Date()))
    setNetwork('TRON_TRC20')
    setTxHash('')
    setEventIndex('0')
    setAssetAmount('')
    setExchangeRate('')
    setFromAddress('')
    setToAddress('')
    setDepositorName('')
    setKrwAmount('')
    setBankTransactionId('')
    setMemo('')
    setAllocations({})
    setFiles([])
    setIsVerified(false)
    setConfirmOpen(false)
    setError('')
  }, [open])

  const openStatementsQuery = useQuery({
    queryKey: [...partnerSettlementQueryKey(partnerId), 'open-statements'],
    queryFn: async () => {
      const [issued, partial] = await Promise.all([
        partnerSettlementsApi.listStatements(partnerId, {
          status: 'ISSUED',
          size: 100,
        }),
        partnerSettlementsApi.listStatements(partnerId, {
          status: 'PARTIALLY_PAID',
          size: 100,
        }),
      ])
      return [...issued.items, ...partial.items].sort((a, b) =>
        a.periodEnd.localeCompare(b.periodEnd),
      )
    },
    enabled: open,
  })
  const openStatements = openStatementsQuery.data ?? []

  const recognizedKrw =
    method === 'USDT'
      ? usdtToKrw(assetAmount, exchangeRate)
      : KRW_AMOUNT_PATTERN.test(krwAmount)
        ? krwAmount
        : null

  const chosen = openStatements.filter((s) => allocations[s.id]?.checked)
  const allocationTotal = chosen.reduce(
    (acc, s) =>
      acc +
      (KRW_AMOUNT_PATTERN.test(allocations[s.id].amount)
        ? BigInt(allocations[s.id].amount)
        : 0n),
    0n,
  )
  const allocationsValid = chosen.every((s) => {
    const amount = allocations[s.id].amount
    return (
      KRW_AMOUNT_PATTERN.test(amount) &&
      BigInt(amount) <= BigInt(s.outstandingAmount)
    )
  })
  const allocationWithinDeposit =
    recognizedKrw !== null && allocationTotal <= BigInt(recognizedKrw)

  const usdtValid =
    TX_HASH_PATTERN.test(txHash.trim()) &&
    isNonNegativeInt(eventIndex) &&
    USDT_AMOUNT_PATTERN.test(assetAmount) &&
    EXCHANGE_RATE_PATTERN.test(exchangeRate) &&
    fromAddress.trim().length >= 10 &&
    toAddress.trim().length >= 10 &&
    recognizedKrw !== null &&
    recognizedKrw !== '0'
  const bankValid =
    depositorName.trim().length > 0 && KRW_AMOUNT_PATTERN.test(krwAmount)
  const isFuture =
    depositedAt.length > 0 && new Date(depositedAt).getTime() > Date.now()
  const filesError = evidenceError(files)

  const body: RecordPartnerSettlementDepositBody = {
    method,
    depositedAt: depositedAt ? new Date(depositedAt).toISOString() : '',
    memo: memo.trim() || undefined,
    allocations: chosen.length
      ? chosen.map((s) => ({
          statementId: s.id,
          krwAmount: allocations[s.id].amount,
        }))
      : undefined,
    ...(method === 'USDT'
      ? {
          network,
          txHash: txHash.trim(),
          eventIndex: Number(eventIndex),
          assetAmount,
          exchangeRate,
          fromAddress: fromAddress.trim(),
          toAddress: toAddress.trim(),
        }
      : {
          krwAmount,
          depositorName: depositorName.trim(),
          bankTransactionId: bankTransactionId.trim() || undefined,
        }),
  }

  const mutation = useMutation({
    mutationFn: async () => {
      const deposit = await partnerSettlementsApi.recordDeposit(
        partnerId,
        body,
        idempotencyKey,
      )
      if (files.length === 0) return { deposit, filesFailed: false }
      try {
        await partnerSettlementsApi.attachFiles(partnerId, deposit.id, files)
        return { deposit, filesFailed: false }
      } catch {
        return { deposit, filesFailed: true }
      }
    },
  })

  const canSubmit =
    (method === 'USDT' ? usdtValid : bankValid) &&
    depositedAt.length > 0 &&
    !isFuture &&
    allocationsValid &&
    allocationWithinDeposit &&
    !filesError &&
    isVerified &&
    !mutation.isPending

  const toggle = (statement: PartnerSettlementStatement, checked: boolean) =>
    setAllocations((prev) => ({
      ...prev,
      [statement.id]: {
        checked,
        amount: prev[statement.id]?.amount ?? statement.outstandingAmount,
      },
    }))

  return (
    <>
      <AdminActionDrawer
        open={open}
        size="lg"
        title="입금 등록"
        description="BRIT 법인 계좌·지갑에 실제로 들어온 입금만 등록해요. 확인 전에는 등록하지 마세요."
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => setConfirmOpen(true)}
            >
              등록
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <FormField label="입금 수단">
            <Select
              value={method}
              onChange={(e) =>
                setMethod(e.target.value as PartnerSettlementDepositMethod)
              }
            >
              <option value="USDT">{settlementDepositMethodLabel('USDT')}</option>
              <option value="BANK_TRANSFER">
                {settlementDepositMethodLabel('BANK_TRANSFER')}
              </option>
            </Select>
          </FormField>
          <FormField
            label="입금 시각"
            error={isFuture ? '지금보다 늦은 시각은 넣을 수 없어요.' : undefined}
          >
            <Input
              type="datetime-local"
              value={depositedAt}
              onChange={(e) => setDepositedAt(e.target.value)}
            />
          </FormField>

          {method === 'USDT' ? (
            <>
              <FormField label="네트워크">
                <Select
                  value={network}
                  onChange={(e) => setNetwork(e.target.value as UsdtNetwork)}
                >
                  {USDT_NETWORKS.map((value) => (
                    <option key={value} value={value}>
                      {usdtNetworkLabel(value)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="TXID"
                hint="앞의 0x는 있어도 없어도 같은 거래로 봐요."
                error={
                  txHash && !TX_HASH_PATTERN.test(txHash.trim())
                    ? 'TXID 형식이 아니에요. 16진수 32~100자예요.'
                    : undefined
                }
              >
                <Input value={txHash} onChange={(e) => setTxHash(e.target.value)} />
              </FormField>
              <FormField
                label="이벤트 번호"
                hint="한 거래에 USDT 전송이 여러 개면 몇 번째 전송인지 넣어요. 보통 0이에요."
              >
                <Input
                  value={eventIndex}
                  inputMode="numeric"
                  onChange={(e) => setEventIndex(e.target.value)}
                />
              </FormField>
              <FormField
                label="받은 USDT 수량"
                error={
                  assetAmount && !USDT_AMOUNT_PATTERN.test(assetAmount)
                    ? '소수점 6자리까지 넣어 주세요.'
                    : undefined
                }
              >
                <Input
                  value={assetAmount}
                  inputMode="decimal"
                  onChange={(e) => setAssetAmount(e.target.value)}
                />
              </FormField>
              <FormField
                label="적용 환율 (1 USDT당 원)"
                error={
                  exchangeRate && !EXCHANGE_RATE_PATTERN.test(exchangeRate)
                    ? '소수점 4자리까지 넣어 주세요.'
                    : undefined
                }
              >
                <Input
                  value={exchangeRate}
                  inputMode="decimal"
                  onChange={(e) => setExchangeRate(e.target.value)}
                />
              </FormField>
              <FormField label="보낸 주소">
                <Input
                  value={fromAddress}
                  onChange={(e) => setFromAddress(e.target.value)}
                />
              </FormField>
              <FormField label="받은 주소 (BRIT 지갑)">
                <Input
                  value={toAddress}
                  onChange={(e) => setToAddress(e.target.value)}
                />
              </FormField>
              <OutcomeNotice
                title="원화 인정액"
                items={[
                  recognizedKrw !== null
                    ? `${formatWon(recognizedKrw)} — 수량 × 환율에서 원 미만은 버려요.`
                    : '수량과 환율을 넣으면 계산돼요.',
                  '수량·환율·원화 금액을 따로 보관해요.',
                ]}
              />
            </>
          ) : (
            <>
              <FormField label="입금자명">
                <Input
                  value={depositorName}
                  onChange={(e) => setDepositorName(e.target.value)}
                />
              </FormField>
              <FormField
                label="입금액 (원)"
                error={
                  krwAmount && !KRW_AMOUNT_PATTERN.test(krwAmount)
                    ? '1원 이상 정수로 넣어 주세요.'
                    : undefined
                }
              >
                <Input
                  value={krwAmount}
                  inputMode="numeric"
                  onChange={(e) => setKrwAmount(e.target.value)}
                />
              </FormField>
              <FormField
                label="은행 거래번호 (선택)"
                hint="넣으면 같은 거래번호로 두 번 등록할 수 없어요."
              >
                <Input
                  value={bankTransactionId}
                  onChange={(e) => setBankTransactionId(e.target.value)}
                />
              </FormField>
            </>
          )}

          <FormField label="배분할 정산서 (선택)" hint="고르지 않으면 미배분으로 남고, 나중에 입금 상세에서 배분할 수 있어요.">
            {openStatementsQuery.isLoading ? (
              <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
            ) : openStatements.length === 0 ? (
              <p className="text-sm text-text-secondary">입금을 기다리는 정산서가 없어요.</p>
            ) : (
              <div className="space-y-2">
                {openStatements.map((statement) => {
                  const row = allocations[statement.id]
                  const tooMuch =
                    row?.checked &&
                    KRW_AMOUNT_PATTERN.test(row.amount) &&
                    BigInt(row.amount) > BigInt(statement.outstandingAmount)
                  return (
                    <div
                      key={statement.id}
                      className="flex flex-wrap items-center gap-3 rounded-ds-sm border border-border p-2"
                    >
                      <CheckboxField
                        label={`${statement.statementNumber} · 남은 ${formatWon(statement.outstandingAmount)}`}
                        checked={Boolean(row?.checked)}
                        onChange={(checked) => toggle(statement, checked)}
                      />
                      {row?.checked ? (
                        <Input
                          aria-label={`${statement.statementNumber} 배분 금액`}
                          className="w-36"
                          value={row.amount}
                          inputMode="numeric"
                          onChange={(e) =>
                            setAllocations((prev) => ({
                              ...prev,
                              [statement.id]: { checked: true, amount: e.target.value },
                            }))
                          }
                        />
                      ) : null}
                      {tooMuch ? (
                        <span className="text-xs text-danger">남은 금액보다 커요.</span>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </FormField>
          {chosen.length > 0 && recognizedKrw !== null ? (
            <OutcomeNotice
              tone={allocationWithinDeposit ? 'neutral' : 'danger'}
              title="배분"
              items={[
                `배분 ${formatWon(allocationTotal.toString())} / 입금 ${formatWon(recognizedKrw)}`,
                allocationWithinDeposit
                  ? `남는 ${formatWon((BigInt(recognizedKrw) - allocationTotal).toString())}은 미배분(초과 입금)으로 남아요.`
                  : '배분 합계가 입금액보다 커요.',
              ]}
            />
          ) : null}

          <FormField
            label="증빙 (선택, 이미지·PDF 최대 5개)"
            error={filesError ?? undefined}
          >
            <Input
              type="file"
              multiple
              accept={SETTLEMENT_EVIDENCE_ACCEPT}
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            />
          </FormField>
          <FormField label="메모 (선택)">
            <Textarea rows={2} value={memo} onChange={(e) => setMemo(e.target.value)} />
          </FormField>
          <CheckboxField
            label={
              method === 'USDT'
                ? '탐색기에서 거래 성공·USDT 토큰·받은 주소·수량을 직접 확인했어요.'
                : '은행 거래 내역에서 입금자·금액·시각을 직접 확인했어요.'
            }
            checked={isVerified}
            onChange={setIsVerified}
          />
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="입금을 등록할까요?"
        description={`${settlementDepositMethodLabel(method)} · ${formatWon(recognizedKrw)}`}
        outcomes={[
          chosen.length > 0
            ? `정산서 ${chosen.length}건에 ${formatWon(allocationTotal.toString())}을 배분하고 상태를 다시 계산해요.`
            : '배분 없이 미배분 입금으로 남아요.',
          '잘못 등록했다면 시스템 관리자가 「입금 확인 취소」로 되돌릴 수 있어요. 기록은 지워지지 않아요.',
        ]}
        confirmLabel="등록"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            const { deposit, filesFailed } = await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: partnerSettlementQueryKey(partnerId),
            })
            await queryClient.invalidateQueries({
              queryKey: ['partner-dashboard', partnerId],
            })
            setConfirmOpen(false)
            onClose()
            if (filesFailed) {
              toast.error(
                `입금 ${deposit.depositNumber}는 등록했지만 증빙을 올리지 못했어요. 입금 상세에서 다시 올려 주세요.`,
              )
            } else {
              toast.success(`입금 ${deposit.depositNumber}를 등록했어요.`)
            }
            onRecorded(deposit.id)
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
