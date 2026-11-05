import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Input,
  ReasonField,
  Select,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import {
  ALL_PARTNER_CLIENT_SCOPES,
  PARTNER_REASON_CATEGORIES,
  partnerClientEnvironmentLabel,
  partnerClientScopeLabel,
  partnerClientTypeLabel,
  partnerLabels,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type {
  PartnerClientEnvironment,
  PartnerClientIssued,
  PartnerClientScopeCode,
  PartnerClientType,
} from '@/shared/types/partner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

export function CreatePartnerClientDrawer({
  open,
  partnerId,
  onClose,
  onIssued,
}: {
  open: boolean
  partnerId: string
  onClose: () => void
  onIssued: (issued: PartnerClientIssued) => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [environment, setEnvironment] =
    useState<PartnerClientEnvironment>('SANDBOX')
  const [clientType, setClientType] = useState<PartnerClientType>('SERVER')
  const [name, setName] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [originsText, setOriginsText] = useState('')
  const [scopes, setScopes] = useState<PartnerClientScopeCode[]>([
    'EXCHANGE_CHARGE',
    'STATUS_READ',
  ])
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setEnvironment('SANDBOX')
    setClientType('SERVER')
    setName('')
    setWebhookUrl('')
    setOriginsText('')
    setScopes(['EXCHANGE_CHARGE', 'STATUS_READ'])
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }, [open])

  const mutation = useMutation({
    mutationFn: () =>
      partnersApi.createClient(partnerId, {
        environment,
        clientType,
        name: name.trim(),
        webhookUrl: webhookUrl.trim() || null,
        scopes,
        origins: originsText
          .split('\n')
          .map((o) => o.trim())
          .filter(Boolean),
        reason: reason.detail.trim(),
      }),
  })

  const canSubmit =
    name.trim().length >= 1 &&
    scopes.length >= 1 &&
    (clientType !== 'PUBLIC_SDK' ||
      originsText.split('\n').some((o) => o.trim())) &&
    reason.detail.trim().length >= 5 &&
    !mutation.isPending

  function toggleScope(scope: PartnerClientScopeCode) {
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    )
  }

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={partnerLabels.clientIssueCta}
        description="서버용이면 비밀키가 한 번만 표시돼요. 안전한 곳에 보관하세요."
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
              onClick={() => setConfirmOpen(true)}
            >
              발급
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <FormField label="환경">
            <Select
              value={environment}
              onChange={(e) =>
                setEnvironment(e.target.value as PartnerClientEnvironment)
              }
            >
              <option value="SANDBOX">테스트</option>
              <option value="PRODUCTION">운영</option>
            </Select>
          </FormField>
          <FormField label="연동 유형">
            <Select
              value={clientType}
              onChange={(e) =>
                setClientType(e.target.value as PartnerClientType)
              }
            >
              <option value="SERVER">서버용 (비밀키)</option>
              <option value="PUBLIC_SDK">웹용 (브라우저)</option>
            </Select>
          </FormField>
          <FormField label="이름">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="알림 URL" hint="선택 · 전환 결과 수신">
            <Input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://..."
            />
          </FormField>
          <FormField
            label="허용 도메인"
            hint={
              clientType === 'PUBLIC_SDK'
                ? '필수. 한 줄에 하나'
                : '선택. 한 줄에 하나'
            }
          >
            <textarea
              className="min-h-20 w-full rounded-ds-sm border border-border bg-surface px-3 py-2 text-sm"
              value={originsText}
              onChange={(e) => setOriginsText(e.target.value)}
              placeholder="https://shop.example"
            />
          </FormField>
          <FormField label="권한">
            <div className="flex flex-wrap gap-2">
              {ALL_PARTNER_CLIENT_SCOPES.map((scope) => {
                const checked = scopes.includes(scope)
                return (
                  <button
                    key={scope}
                    type="button"
                    className={`rounded-ds-sm border px-2 py-1 text-xs ${
                      checked
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-border text-text-secondary'
                    }`}
                    onClick={() => toggleScope(scope)}
                  >
                    {partnerClientScopeLabel(scope)}
                  </button>
                )
              })}
            </div>
          </FormField>
          <ReasonField
            value={reason}
            categories={PARTNER_REASON_CATEGORIES}
            onChange={setReason}
          />
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title="연동 키를 발급할까요?"
        description={`${partnerClientEnvironmentLabel(environment)} · ${partnerClientTypeLabel(clientType)}`}
        confirmLabel="발급"
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            const issued = await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: ['partner-clients', partnerId],
            })
            toast.success('연동 키를 발급했어요.')
            setConfirmOpen(false)
            onClose()
            onIssued(issued)
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
