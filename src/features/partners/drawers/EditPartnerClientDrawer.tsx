import {
  AdminActionDrawer,
  Button,
  CheckboxField,
  ConfirmDialog,
  DataNotice,
  DefinitionList,
  FormField,
  FormStack,
  Input,
  OutcomeNotice,
  ReasonField,
  Select,
  Textarea,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import {
  PARTNER_REASON_CATEGORIES,
  partnerClientEnvironmentLabel,
  partnerClientFieldLabel,
  partnerClientProcessingModelLabel,
  partnerClientSecretKindLabel,
  partnerLabels,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  PartnerClient,
  PartnerClientInFlight,
  PartnerClientProcessingModel,
  PartnerClientUpdated,
  UpdatePartnerClientBody,
} from '@/shared/types/partner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

type FormState = {
  name: string
  originsText: string
  webhookUrl: string
  processingModel: PartnerClientProcessingModel
  operationsBaseUrl: string
  issueWebhookSecret: boolean
  issueOperationsSigningSecret: boolean
}

function initialForm(client: PartnerClient): FormState {
  return {
    name: client.name,
    originsText: client.origins.join('\n'),
    webhookUrl: client.webhookUrl ?? '',
    processingModel: client.processingModel,
    operationsBaseUrl: client.operationsBaseUrl ?? '',
    issueWebhookSecret: false,
    issueOperationsSigningSecret: false,
  }
}

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * 허용 도메인은 `https://shop.example`처럼 origin만 받는다.
 * 경로·끝 슬래시가 있으면 업체가 보내는 returnOrigin과 헷갈리기 쉬워 미리 막는다.
 */
function findOriginProblem(origins: string[]): string | null {
  for (const raw of origins) {
    let url: URL
    try {
      url = new URL(raw)
    } catch {
      return `"${raw}"는 주소 형식이 아니에요. https://shop.example 처럼 넣어 주세요.`
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return `"${raw}"는 http(s) 주소가 아니에요.`
    }
    if (url.origin !== raw) {
      return `"${raw}"에서 경로·끝 슬래시를 빼고 "${url.origin}"만 넣어 주세요.`
    }
  }
  return null
}

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && b.every((v) => a.includes(v))
}

function show(value: string | null | undefined): string {
  return value && value.length > 0 ? value : '없음'
}

/** 폼과 현재 값을 비교해 바뀐 필드만 담은 요청 본문을 만든다. */
function buildBody(
  client: PartnerClient,
  form: FormState,
  reason: string,
): UpdatePartnerClientBody {
  const body: UpdatePartnerClientBody = { reason }
  const name = form.name.trim()
  if (name !== client.name) body.name = name

  const origins = splitLines(form.originsText)
  if (!sameSet(client.origins, origins)) body.origins = origins

  const webhookUrl = form.webhookUrl.trim() || null
  if (webhookUrl !== client.webhookUrl) body.webhookUrl = webhookUrl

  if (form.processingModel !== client.processingModel) {
    body.processingModel = form.processingModel
  }
  const operationsBaseUrl =
    form.processingModel === 'BRIT_OPERATIONS'
      ? form.operationsBaseUrl.trim() || null
      : client.operationsBaseUrl
  if (operationsBaseUrl !== client.operationsBaseUrl) {
    body.operationsBaseUrl = operationsBaseUrl
  }
  if (form.issueWebhookSecret) body.issueWebhookSecret = true
  if (form.issueOperationsSigningSecret) {
    body.issueOperationsSigningSecret = true
  }
  return body
}

/** 저장 전에 "무엇이 어떻게 바뀌는지"를 미리 보여 준다. 서버 규칙과 같은 순서로 쓴다. */
function previewOutcomes(client: PartnerClient, body: UpdatePartnerClientBody) {
  const lines: string[] = []
  let risky = false

  if (body.name !== undefined) {
    lines.push(`이름: ${client.name} → ${body.name}`)
  }
  if (body.origins !== undefined) {
    const removed = client.origins.filter((o) => !body.origins!.includes(o))
    lines.push(
      `허용 도메인: ${show(client.origins.join(', '))} → ${show(body.origins.join(', '))}`,
    )
    lines.push(
      '새 충전·환전·연결 요청부터 적용돼요. 이미 열린 팝업은 처음 받은 도메인으로 결과를 보내요.',
    )
    if (removed.length > 0) {
      risky = true
      lines.push(
        `${removed.join(', ')}에서 시작하는 요청은 이제 거절돼요 (LINK_ORIGIN_NOT_ALLOWED).`,
      )
    }
  }
  if (body.webhookUrl !== undefined) {
    lines.push(`알림 URL: ${show(client.webhookUrl)} → ${show(body.webhookUrl)}`)
    if (body.webhookUrl) {
      lines.push('아직 보내지 않은 알림도 새 주소로 보내요.')
      if (!client.webhookUrl) {
        lines.push('알림 서명 키가 새로 발급돼요.')
      }
    } else {
      risky = true
      lines.push('보내지 못한 알림 전송을 멈춰요. 나중에 업체 결과 확인 화면에서 다시 보낼 수 있어요.')
    }
  }
  if (body.processingModel !== undefined) {
    lines.push(
      `처리 방식: ${partnerClientProcessingModelLabel(client.processingModel)} → ${partnerClientProcessingModelLabel(body.processingModel)}`,
    )
    if (body.processingModel === 'BRIT_OPERATIONS') {
      lines.push('Operations 서명 키가 새로 발급돼요.')
    }
  }
  if (body.operationsBaseUrl !== undefined) {
    lines.push(
      `Operations URL: ${show(client.operationsBaseUrl)} → ${show(body.operationsBaseUrl)}`,
    )
    lines.push(
      '진행 중인 충전·환전도 다음 호출부터 새 주소를 써요. 새 서버가 이전 거래를 조회할 수 있어야 해요.',
    )
  }
  if (body.issueWebhookSecret || body.issueOperationsSigningSecret) {
    risky = true
    lines.push(
      '선택한 서명 키를 새로 발급해요. 이전 키도 24시간 동안 함께 서명해서 보내니, 그 안에 업체 서버에 새 키를 반영해 주세요.',
    )
  }
  return { lines, risky }
}

/** Operations 쪽 연동 대상이 바뀌는지 — 진행 중 거래가 있으면 결과 조회가 엇갈린다. */
function switchesOperations(body: UpdatePartnerClientBody): boolean {
  return (
    body.operationsBaseUrl !== undefined || body.processingModel !== undefined
  )
}

/** 점검 결과를 확인 창 문구로 바꾼다. Operations 전환이 막혀 있으면 위험으로 본다. */
function inFlightOutcomes(
  body: UpdatePartnerClientBody,
  inFlight: PartnerClientInFlight | undefined,
): { lines: string[]; risky: boolean } {
  if (!inFlight) return { lines: [], risky: false }
  const lines: string[] = []
  const opsBlocked =
    switchesOperations(body) && !inFlight.readyToSwitchOperations
  if (opsBlocked) {
    lines.push(
      '아직 끝나지 않은 거래가 있어요. 지금 바꾸면 결과 확인이 새 주소로 가서 수동 정산이 늘 수 있어요.',
    )
  }
  if (switchesOperations(body) || body.webhookUrl !== undefined) {
    lines.push(...inFlight.notices)
  }
  return { lines, risky: opsBlocked }
}

export function EditPartnerClientDrawer({
  open,
  partnerId,
  client,
  onClose,
  onUpdated,
}: {
  open: boolean
  partnerId: string
  client: PartnerClient | null
  onClose: () => void
  onUpdated: (result: PartnerClientUpdated) => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<FormState | null>(null)
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !client) {
      setForm(null)
      return
    }
    setForm(initialForm(client))
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open, client])

  const body = useMemo(
    () =>
      client && form ? buildBody(client, form, reason.detail.trim()) : null,
    [client, form, reason.detail],
  )
  const preview = useMemo(
    () => (client && body ? previewOutcomes(client, body) : null),
    [client, body],
  )

  const checksInFlight = Boolean(
    body && (switchesOperations(body) || body.webhookUrl !== undefined),
  )
  const inFlightQuery = useQuery({
    queryKey: ['partner-client-in-flight', partnerId, client?.id],
    queryFn: () => partnersApi.getClientInFlight(partnerId, client!.id),
    enabled: open && Boolean(client) && checksInFlight,
    staleTime: 0,
  })

  const mutation = useMutation({
    mutationFn: (payload: UpdatePartnerClientBody) =>
      partnersApi.updateClient(partnerId, client!.id, payload),
  })

  if (!client || !form || !body || !preview) return null

  const origins = splitLines(form.originsText)
  const originProblem = findOriginProblem(origins)
  const originsRequired = client.clientType === 'PUBLIC_SDK' && origins.length === 0
  const opsUrlMissing =
    form.processingModel === 'BRIT_OPERATIONS' && !form.operationsBaseUrl.trim()
  const hasChange = preview.lines.length > 0
  const inFlight = checksInFlight ? inFlightQuery.data : undefined
  const inFlightPreview = inFlightOutcomes(body, inFlight)
  const confirmOutcomes = [...preview.lines, ...inFlightPreview.lines]
  const confirmDanger = preview.risky || inFlightPreview.risky
  const canSubmit =
    hasChange &&
    form.name.trim().length >= 1 &&
    !originProblem &&
    !originsRequired &&
    !opsUrlMissing &&
    reason.detail.trim().length >= 5 &&
    !mutation.isPending

  function patch(next: Partial<FormState>) {
    setForm((prev) => (prev ? { ...prev, ...next } : prev))
  }

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={partnerLabels.clientEditTitle}
        description={`${client.clientId} · ${partnerClientEnvironmentLabel(client.environment)}. ${partnerLabels.clientEditDescription}`}
        size="lg"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => {
                // 점검은 스냅샷이다 — 저장 직전에 한 번 더 센다.
                if (checksInFlight) void inFlightQuery.refetch()
                setConfirmOpen(true)
              }}
            >
              저장
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <FormField label="이름">
            <Input
              value={form.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </FormField>
          <FormField
            label="허용 도메인"
            hint={
              client.clientType === 'PUBLIC_SDK'
                ? '필수. 한 줄에 하나. 도메인 이전 중에는 옛 주소와 새 주소를 함께 두세요.'
                : '한 줄에 하나. 도메인 이전 중에는 옛 주소와 새 주소를 함께 두세요.'
            }
          >
            <Textarea
              className="min-h-24"
              value={form.originsText}
              onChange={(e) => patch({ originsText: e.target.value })}
              placeholder="https://shop.example"
            />
          </FormField>
          {originProblem ? (
            <p className="text-sm text-danger">{originProblem}</p>
          ) : null}
          {originsRequired ? (
            <p className="text-sm text-danger">
              웹용 연동 키는 허용 도메인이 하나 이상 있어야 해요.
            </p>
          ) : null}
          <FormField label="알림 URL" hint="비우면 알림(Webhook)을 보내지 않아요">
            <Input
              value={form.webhookUrl}
              onChange={(e) => patch({ webhookUrl: e.target.value })}
              placeholder="https://shop.example/webhooks/brit"
            />
          </FormField>
          <FormField label="처리 방식">
            <Select
              value={form.processingModel}
              onChange={(e) =>
                patch({
                  processingModel: e.target.value as PartnerClientProcessingModel,
                })
              }
            >
              <option value="LEGACY_CONFIRM">
                {partnerClientProcessingModelLabel('LEGACY_CONFIRM')}
              </option>
              <option value="BRIT_OPERATIONS">
                {partnerClientProcessingModelLabel('BRIT_OPERATIONS')}
              </option>
            </Select>
          </FormField>
          {form.processingModel === 'BRIT_OPERATIONS' ? (
            <FormField
              label="Operations URL"
              hint="필수. Brit이 충전·환전 결과를 요청하는 업체 서버 주소"
            >
              <Input
                value={form.operationsBaseUrl}
                onChange={(e) => patch({ operationsBaseUrl: e.target.value })}
                placeholder="https://api.shop.example"
              />
            </FormField>
          ) : null}
          <FormField label="서명 키 재발급" hint="이전 키는 24시간 동안 함께 쓰고 그 뒤 만료돼요">
            <div className="space-y-2">
              <CheckboxField
                label="알림 서명 키 새로 발급"
                checked={form.issueWebhookSecret}
                disabled={!form.webhookUrl.trim()}
                onChange={(checked) => patch({ issueWebhookSecret: checked })}
              />
              <CheckboxField
                label="Operations 서명 키 새로 발급"
                checked={form.issueOperationsSigningSecret}
                disabled={form.processingModel !== 'BRIT_OPERATIONS'}
                onChange={(checked) =>
                  patch({ issueOperationsSigningSecret: checked })
                }
              />
            </div>
          </FormField>
          {hasChange ? (
            <OutcomeNotice
              title="저장하면"
              tone={preview.risky ? 'warning' : 'neutral'}
              items={preview.lines}
            />
          ) : (
            <DataNotice>아직 바뀐 값이 없어요.</DataNotice>
          )}
          {checksInFlight ? (
            <InFlightCheck
              loading={inFlightQuery.isFetching && !inFlightQuery.data}
              error={inFlightQuery.isError ? formatApiError(inFlightQuery.error) : null}
              inFlight={inFlightQuery.data}
              blocked={inFlightPreview.risky}
              onRetry={() => void inFlightQuery.refetch()}
            />
          ) : null}
          <ReasonField
            value={reason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="연동 설정을 바꿀까요?"
        description={client.clientId}
        outcomes={confirmOutcomes}
        outcomeTitle="저장하면"
        danger={confirmDanger}
        confirmLabel="저장"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            const result = await mutation.mutateAsync(body)
            await queryClient.invalidateQueries({
              queryKey: ['partner-clients', partnerId],
            })
            toast.success('연동 설정을 바꿨어요.')
            setConfirmOpen(false)
            onClose()
            onUpdated(result)
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}

/** 연동 주소 전환 전 점검 — 이 연동 키로 아직 끝나지 않은 거래·알림 수. */
function InFlightCheck({
  loading,
  error,
  inFlight,
  blocked,
  onRetry,
}: {
  loading: boolean
  error: string | null
  inFlight: PartnerClientInFlight | undefined
  blocked: boolean
  onRetry: () => void
}) {
  if (loading) {
    return <DataNotice>진행 중인 거래를 세고 있어요…</DataNotice>
  }
  if (error || !inFlight) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-danger">
          진행 중인 거래를 확인하지 못했어요. {error ?? ''}
        </p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          다시 확인
        </Button>
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <DefinitionList
        items={[
          {
            label: '업체 응답 대기 거래',
            value: `${inFlight.inFlightExchangeCount}건`,
          },
          {
            label: '처리 중인 결제',
            value: `${inFlight.processingPaymentIntentCount}건`,
          },
          {
            label: '업체 결과 확인 대기',
            value: `${inFlight.reconciliationRequiredCount}건`,
          },
          {
            label: '보내지 않은 알림',
            value: `${inFlight.pendingWebhookDeliveryCount}건`,
          },
          {
            label: '전송이 멈춘 알림',
            value: `${inFlight.failedWebhookDeliveryCount}건`,
          },
          { label: '확인 시각', value: formatDateTime(inFlight.checkedAt) },
        ]}
      />
      {inFlight.notices.length > 0 ? (
        <OutcomeNotice
          title={inFlight.message}
          tone={blocked ? 'warning' : 'neutral'}
          items={inFlight.notices}
        />
      ) : (
        <DataNotice>{inFlight.message}</DataNotice>
      )}
      <Button variant="secondary" size="sm" onClick={onRetry}>
        다시 확인
      </Button>
    </div>
  )
}

/**
 * PATCH 응답의 changeSummary를 그대로 보여 준다.
 * 새 서명 키 원문은 여기서 한 번만 볼 수 있다.
 */
export function PartnerClientUpdateResultDrawer({
  result,
  onClose,
}: {
  result: PartnerClientUpdated | null
  onClose: () => void
}) {
  const summary = result?.changeSummary
  const secrets = result
    ? [
        result.webhookSecretPlaintext
          ? {
              label: partnerClientSecretKindLabel('WEBHOOK_SECRET'),
              value: result.webhookSecretPlaintext,
            }
          : null,
        result.operationsSigningSecretPlaintext
          ? {
              label: partnerClientSecretKindLabel('OPERATIONS_SIGNING_SECRET'),
              value: result.operationsSigningSecretPlaintext,
            }
          : null,
      ].filter((item): item is { label: string; value: string } => item != null)
    : []

  return (
    <AdminActionDrawer
      open={Boolean(result)}
      title={partnerLabels.clientUpdatedTitle}
      description={
        secrets.length > 0
          ? '이 화면을 닫으면 새 서명 키 원문을 다시 볼 수 없어요.'
          : undefined
      }
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <Button size="sm" onClick={onClose}>
            확인했어요
          </Button>
        </div>
      }
    >
      {result && summary ? (
        <FormStack gap="4">
          <DefinitionList
            items={[
              { label: '연동 ID', value: result.clientId },
              {
                label: '바뀐 항목',
                value:
                  summary.changedFields.length > 0
                    ? summary.changedFields.map(partnerClientFieldLabel).join(', ')
                    : '없음',
              },
              {
                label: '새 주소로 옮긴 알림',
                value: `${summary.webhookDeliveriesRedirected}건`,
              },
              {
                label: '전송을 멈춘 알림',
                value: `${summary.webhookDeliveriesSkipped}건`,
              },
              ...secrets,
              ...(result.previousKeyExpiresAt
                ? [
                    {
                      label: '이전 키 만료',
                      value: formatDateTime(result.previousKeyExpiresAt),
                    },
                  ]
                : []),
            ]}
          />
          {summary.notices.length > 0 ? (
            <OutcomeNotice
              title="확인할 것"
              tone={secrets.length > 0 ? 'warning' : 'neutral'}
              items={summary.notices}
            />
          ) : null}
        </FormStack>
      ) : null}
    </AdminActionDrawer>
  )
}
