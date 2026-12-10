import {
  AdminActionDrawer,
  Button,
  DataNotice,
  DefinitionList,
  FormStack,
  OutcomeNotice,
} from '@/design-system'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type { PartnerClient, PartnerWebhookTestResult } from '@/shared/types/partner'
import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'

/**
 * 업체 알림(Webhook) 수신 점검. 실제와 같은 서명으로 `WEBHOOK_TEST` 이벤트를 한 번 보낸다.
 * 원장·알림 전송 기록은 바뀌지 않아서 확인 대화상자 없이 바로 보낸다.
 */
export function PartnerClientWebhookTestDrawer({
  partnerId,
  client,
  onClose,
}: {
  partnerId: string
  client: PartnerClient | null
  onClose: () => void
}) {
  const mutation = useMutation({
    mutationFn: (target: PartnerClient) =>
      partnersApi.testClientWebhook(partnerId, target.id),
  })
  const { reset } = mutation

  useEffect(() => {
    reset()
  }, [client, reset])

  const result: PartnerWebhookTestResult | undefined = mutation.data

  return (
    <AdminActionDrawer
      open={Boolean(client)}
      title="알림 수신 테스트"
      description={
        client
          ? `${client.clientId}의 알림 URL로 테스트 이벤트를 한 번 보내요. 거래·알림 기록은 바뀌지 않아요.`
          : undefined
      }
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            닫기
          </Button>
          <Button
            size="sm"
            disabled={!client || mutation.isPending}
            onClick={() => client && mutation.mutate(client)}
          >
            {mutation.isPending
              ? '보내는 중…'
              : result
                ? '다시 보내기'
                : '테스트 전송'}
          </Button>
        </div>
      }
    >
      {client ? (
        <FormStack gap="4">
          <DefinitionList
            items={[{ label: '보낼 주소', value: client.webhookUrl ?? '없음' }]}
          />
          {mutation.isError ? (
            <p className="text-sm text-danger">{formatApiError(mutation.error)}</p>
          ) : null}
          {result ? (
            <>
              <OutcomeNotice
                title={result.ok ? '받을 준비가 됐어요' : '업체 서버를 확인해 주세요'}
                tone={result.ok ? 'neutral' : 'danger'}
                items={[result.message]}
              />
              <DefinitionList
                items={[
                  {
                    label: '응답',
                    value:
                      result.httpStatus != null
                        ? `HTTP ${result.httpStatus} · ${result.durationMs}ms`
                        : `응답 없음 · ${result.durationMs}ms`,
                  },
                  { label: '테스트 이벤트 id', value: result.eventId },
                  { label: '서명 키 id', value: result.keyId },
                  {
                    label: '이전 키 서명',
                    value: result.sentPreviousSignature
                      ? '함께 보냄 (키 회전 유예 중)'
                      : '보내지 않음',
                  },
                  ...(result.responseSnippet
                    ? [{ label: '응답 본문', value: result.responseSnippet }]
                    : []),
                ]}
              />
            </>
          ) : (
            <DataNotice>
              업체 서버는 {`{ "event": "WEBHOOK_TEST" }`} 이벤트에 2xx로만 응답하면 돼요.
            </DataNotice>
          )}
        </FormStack>
      ) : null}
    </AdminActionDrawer>
  )
}
