import {
  ActionDialog,
  BackLink,
  Button,
  Checklist,
  DefinitionList,
  EmptyState,
  PageHeader,
  Section,
  Surface,
  Textarea,
  UserStatusBadge,
} from '@/design-system'
import { formatApiError } from '@/shared/api/types'
import { approvalsApi, getBankDisplayName } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

export function ApprovalDetailPage() {
  const { userId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: detail, isLoading } = useQuery({
    queryKey: ['approval', userId],
    queryFn: () => approvalsApi.getDetail(userId),
    enabled: Boolean(userId),
  })

  const [checks, setChecks] = useState({
    identity: false,
    phone: false,
    bank: false,
    holder: false,
  })
  const [reviewReason, setReviewReason] = useState('')
  const [rejectOpen, setRejectOpen] = useState(false)
  const [error, setError] = useState('')
  const [dialogError, setDialogError] = useState('')

  const checklistItems = useMemo(
    () => [
      {
        id: 'identity',
        label: '신원(실명·주민번호) 확인',
        checked: checks.identity,
      },
      { id: 'phone', label: '전화번호 확인', checked: checks.phone },
      { id: 'bank', label: '계좌 정보 확인', checked: checks.bank },
      { id: 'holder', label: '예금주명 일치', checked: checks.holder },
    ],
    [checks],
  )

  const isPending = detail?.status === 'PENDING'
  const canApprove =
    isPending &&
    checks.identity &&
    checks.phone &&
    checks.bank &&
    checks.holder

  const approve = useMutation({
    mutationFn: () =>
      approvalsApi.approve(userId, {
        identityChecked: checks.identity,
        phoneChecked: checks.phone,
        bankAccountChecked: checks.bank,
        holderNameMatched: checks.holder,
        reviewReason: reviewReason.trim() || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['approvals'] })
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      await queryClient.invalidateQueries({ queryKey: ['approval', userId] })
      navigate('/users/approvals')
    },
  })

  const reject = useMutation({
    mutationFn: (rejectionReason: string) =>
      approvalsApi.reject(userId, {
        identityChecked: checks.identity,
        phoneChecked: checks.phone,
        bankAccountChecked: checks.bank,
        holderNameMatched: checks.holder,
        rejectionReason,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['approvals'] })
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      await queryClient.invalidateQueries({ queryKey: ['approval', userId] })
      navigate('/users/approvals')
    },
  })

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중…
      </p>
    )
  }

  if (!detail) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title="승인 대기 건이 없습니다"
          description="이미 처리됐거나 PENDING 상태가 아닙니다."
          actionLabel="목록으로"
          onAction={() => navigate('/users/approvals')}
        />
      </div>
    )
  }

  const ba = detail.bankAccount

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/users/approvals">← 가입 승인 목록</BackLink>
      <PageHeader
        title={detail.name}
        description={`${detail.loginId} · 가입 승인 검토`}
        actions={<UserStatusBadge status={detail.status} />}
      />

      {!isPending ? (
        <p className="mb-4 rounded-ds-sm bg-warning-soft px-3 py-2 text-sm text-text-body">
          이미 처리됨 — 현재 상태: {detail.status}
          {detail.rejectionReason
            ? ` · 반려 사유: ${detail.rejectionReason}`
            : ''}
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Surface>
          <Section title="신청 정보">
            <DefinitionList
              items={[
                { label: '이름', value: detail.name },
                {
                  label: '주민등록번호',
                  value: detail.residentRegistrationNumberMasked,
                },
                { label: '통신사', value: detail.mobileCarrier },
                { label: '휴대전화', value: maskPhone(detail.phoneE164) },
                { label: '로그인 ID', value: detail.loginId },
                { label: '닉네임', value: detail.nickname ?? '—' },
                {
                  label: '제출 시각',
                  value: formatDateTime(detail.registrationSubmittedAt),
                },
              ]}
            />
          </Section>
        </Surface>

        <Surface>
          <Section title="계좌 정보">
            {ba ? (
              <DefinitionList
                items={[
                  {
                    label: '은행',
                    value: getBankDisplayName(ba.bankCode),
                  },
                  { label: '계좌번호', value: ba.accountNumberMasked },
                  { label: '예금주', value: ba.holderName },
                  { label: '계좌 상태', value: ba.status },
                ]}
              />
            ) : (
              <p className="text-sm text-text-secondary">계좌 정보 없음</p>
            )}
          </Section>
        </Surface>
      </div>

      <Surface className="mt-5">
        <Section
          title="관리자 검토"
          description="승인 시 확인 항목 4개를 모두 체크해야 합니다. (brit-api Approve DTO)"
        >
          <Checklist
            items={checklistItems}
            onChange={(id, checked) => {
              if (!isPending) return
              setChecks((prev) => ({ ...prev, [id]: checked }))
            }}
          />
          <label className="mt-4 block text-caption text-text-tertiary">
            검토 메모 (승인 시 선택)
          </label>
          <Textarea
            className="mt-1"
            rows={2}
            value={reviewReason}
            onChange={(e) => setReviewReason(e.target.value)}
            disabled={!isPending}
          />
          {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={!canApprove || approve.isPending}
              onClick={() => {
                setError('')
                approve.mutate(undefined, {
                  onError: (e) => setError(formatApiError(e)),
                })
              }}
            >
              승인
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={!isPending || reject.isPending}
              onClick={() => {
                setDialogError('')
                setRejectOpen(true)
              }}
            >
              반려
            </Button>
            <Link
              to={`/users/${detail.id}`}
              className="inline-flex items-center rounded-ds-sm border border-border px-3 py-1.5 text-sm text-text-secondary hover:bg-bg"
            >
              사용자 상세
            </Link>
          </div>
        </Section>
      </Surface>

      <ActionDialog
        open={rejectOpen}
        title="가입 반려"
        description="사용자에게 반려 사유가 안내됩니다."
        confirmLabel="반려"
        danger
        reasonRequired
        reasonLabel="반려 사유"
        error={dialogError}
        onClose={() => setRejectOpen(false)}
        onConfirm={async (reason) => {
          setDialogError('')
          try {
            await reject.mutateAsync(reason)
          } catch (e) {
            setDialogError(formatApiError(e))
            throw e
          }
        }}
      />
    </div>
  )
}
