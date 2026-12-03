import {
  ActionDialog,
  AdminActionDrawer,
  Badge,
  Button,
  CheckboxField,
  Checklist,
  ConfirmDialog,
  DefinitionList,
  FormField,
  Input,
  RelativeTime,
  useToast,
} from '@/design-system'
import {
  reviewWorkLabel,
  reviewWorkTone,
} from '@/features/users/lib/userDisplay'
import { formatApiError } from '@/shared/api/types'
import { approvalsApi, getBankDisplayName } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'

const EXTERNAL_AUTH_URL = import.meta.env.VITE_EXTERNAL_IDENTITY_URL as
  | string
  | undefined

type Props = {
  userId: string | null
  open: boolean
  onClose: () => void
  onCompleted?: () => void
}

export function RegistrationReviewDrawer({
  userId,
  open,
  onClose,
  onCompleted,
}: Props) {
  const queryClient = useQueryClient()
  const { push: toast } = useToast()
  const [checks, setChecks] = useState({
    identity: false,
    phone: false,
    bank: false,
    holder: false,
  })
  const [externalVerified, setExternalVerified] = useState(false)
  const [reviewMemo, setReviewMemo] = useState('')
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [error, setError] = useState('')

  const { data: detail, isLoading } = useQuery({
    queryKey: ['approval', userId],
    queryFn: () => approvalsApi.getDetail(userId!),
    enabled: open && Boolean(userId),
  })

  useEffect(() => {
    if (open && userId) {
      setChecks({ identity: false, phone: false, bank: false, holder: false })
      setExternalVerified(false)
      setReviewMemo('')
      setError('')
      setApproveOpen(false)
      setRejectOpen(false)
    }
  }, [open, userId])

  const checklistItems = useMemo(
    () => [
      { id: 'identity', label: '신원 확인', checked: checks.identity },
      { id: 'bank', label: '계좌 정보 확인', checked: checks.bank },
      { id: 'phone', label: '전화번호 확인', checked: checks.phone },
      { id: 'holder', label: '예금주명 일치', checked: checks.holder },
    ],
    [checks],
  )

  const checkedCount = Object.values(checks).filter(Boolean).length
  const isPending = detail?.status === 'PENDING'
  const ba = detail?.bankAccount ?? null
  const holderMatch =
    Boolean(ba) &&
    Boolean(detail) &&
    ba!.holderName.trim() === detail!.name.trim()

  const waitMinutes = detail
    ? Math.floor(
        (Date.now() - new Date(detail.registrationSubmittedAt).getTime()) /
          60_000,
      )
    : 0
  const waitDays = Math.floor(waitMinutes / (60 * 24))
  const longWait = waitDays >= 1 || waitMinutes >= 60

  const reviewIssues = useMemo(() => {
    const issues: string[] = []
    if (!detail) return issues
    if (!ba) issues.push('계좌 미비')
    if (ba && !holderMatch) issues.push('예금주 불일치')
    if (EXTERNAL_AUTH_URL && !externalVerified && isPending) {
      issues.push('외부 실명인증 미확인')
    }
    if (!EXTERNAL_AUTH_URL && isPending) {
      issues.push('외부 인증 URL 미설정')
    }
    return issues
  }, [detail, ba, holderMatch, externalVerified, isPending])

  const canApprove =
    isPending &&
    externalVerified &&
    checks.identity &&
    checks.phone &&
    checks.bank &&
    checks.holder &&
    Boolean(ba) &&
    holderMatch

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['approvals'] })
    await queryClient.invalidateQueries({ queryKey: ['users'] })
    await queryClient.invalidateQueries({ queryKey: ['work-queue'] })
    await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
    if (userId) {
      await queryClient.invalidateQueries({ queryKey: ['approval', userId] })
      await queryClient.invalidateQueries({ queryKey: ['user', userId] })
    }
  }

  const approve = useMutation({
    mutationFn: () =>
      approvalsApi.approve(userId!, {
        identityChecked: checks.identity,
        phoneChecked: checks.phone,
        bankAccountChecked: checks.bank,
        holderNameMatched: checks.holder,
        reviewReason: [
          reviewMemo.trim() || null,
          externalVerified ? '외부 실명인증 결과 확인 완료' : null,
        ]
          .filter(Boolean)
          .join(' / '),
      }),
    onSuccess: async () => {
      await invalidate()
      toast('가입을 승인했어요.')
      onCompleted?.()
      onClose()
    },
  })

  const reject = useMutation({
    mutationFn: (rejectionReason: string) =>
      approvalsApi.reject(userId!, {
        identityChecked: checks.identity,
        phoneChecked: checks.phone,
        bankAccountChecked: checks.bank,
        holderNameMatched: checks.holder,
        rejectionReason,
      }),
    onSuccess: async () => {
      await invalidate()
      toast('가입을 반려했어요.', 'neutral')
      onCompleted?.()
      onClose()
    },
  })

  return (
    <>
      <AdminActionDrawer
        open={open}
        title="가입 승인"
        size="md"
        onClose={onClose}
        footer={
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={!isPending || reject.isPending}
              onClick={() => {
                setError('')
                setRejectOpen(true)
              }}
            >
              반려
            </Button>
            <Button
              size="sm"
              disabled={!canApprove || approve.isPending || !isPending}
              onClick={() => {
                setError('')
                setApproveOpen(true)
              }}
            >
              승인
            </Button>
          </div>
        }
      >
        {isLoading || !detail ? (
          <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
        ) : (
          <div className="space-y-3">
            <header className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-text">{detail.name}</p>
                <Badge tone={reviewWorkTone(detail.status)}>
                  {reviewWorkLabel(detail.status)}
                </Badge>
                {longWait && isPending ? (
                  <Badge tone="warning">장기 대기</Badge>
                ) : null}
              </div>
              <p className="text-sm text-text-secondary">
                {detail.loginId} · 신청{' '}
                {formatDateTime(detail.registrationSubmittedAt)} · 대기{' '}
                <RelativeTime
                  iso={detail.registrationSubmittedAt}
                  warnAfterMinutes={60}
                />
              </p>
              {!isPending ? (
                <p className="rounded-ds-sm bg-bg px-3 py-2 text-sm text-text-secondary">
                  심사 완료 건이에요. 조회만 가능해요.
                </p>
              ) : null}
            </header>

            {isPending && reviewIssues.length > 0 ? (
              <p className="rounded-ds-sm bg-warning-soft px-3 py-2 text-sm text-text-body">
                ⚠ 확인 필요 {reviewIssues.length}건 · {reviewIssues.join(' / ')}
              </p>
            ) : null}

            <section className="space-y-1.5 border-t border-border pt-3">
              <h3 className="text-sm font-semibold text-text">기본 정보</h3>
              <DefinitionList
                dense
                columns={2}
                items={[
                  { label: '이름', value: detail.name },
                  { label: '생년월일', value: detail.birthDate },
                  {
                    label: '성별',
                    value: detail.genderCode === 'M' ? '남' : '여',
                  },
                  { label: '통신사', value: detail.mobileCarrier },
                  { label: '휴대전화', value: maskPhone(detail.phoneE164) },
                  { label: '로그인 ID', value: detail.loginId },
                  {
                    label: '주민번호',
                    value: detail.residentRegistrationNumberMasked,
                  },
                  { label: '닉네임', value: detail.nickname ?? '—' },
                ]}
              />
            </section>

            <section className="space-y-1.5 border-t border-border pt-3">
              <h3 className="text-sm font-semibold text-text">계좌</h3>
              {ba ? (
                <DefinitionList
                  dense
                  columns={2}
                  items={[
                    {
                      label: '은행',
                      value: getBankDisplayName(ba.bankCode),
                    },
                    { label: '예금주', value: ba.holderName },
                    {
                      label: '계좌번호',
                      value: ba.accountNumberMasked,
                    },
                    {
                      label: '일치',
                      value: holderMatch ? (
                        <Badge tone="success">일치</Badge>
                      ) : (
                        <Badge tone="warning">불일치</Badge>
                      ),
                    },
                  ]}
                />
              ) : (
                <p className="text-sm text-warning">계좌 정보 없음</p>
              )}
            </section>

            <section className="space-y-2 border-t border-border pt-3">
              <h3 className="text-sm font-semibold text-text">외부 실명인증</h3>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={externalVerified ? 'success' : 'warning'}>
                  {externalVerified ? '확인 완료' : '운영자 확인 필요'}
                </Badge>
                <span
                  title={
                    !EXTERNAL_AUTH_URL
                      ? '외부 인증 사이트가 설정되지 않았어요.'
                      : undefined
                  }
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!EXTERNAL_AUTH_URL}
                    onClick={() => {
                      if (EXTERNAL_AUTH_URL) {
                        window.open(
                          EXTERNAL_AUTH_URL,
                          '_blank',
                          'noopener,noreferrer',
                        )
                      }
                    }}
                  >
                    외부 인증 사이트 열기 ↗
                  </Button>
                </span>
              </div>
              <CheckboxField
                label="외부 인증 결과 확인 완료"
                checked={externalVerified}
                onChange={setExternalVerified}
                disabled={!isPending}
              />
            </section>

            <section className="space-y-[var(--space-2)] border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-text">승인 체크</h3>
                <p
                  className={`text-sm ${
                    checkedCount === 4
                      ? 'font-medium text-success'
                      : 'text-text-secondary'
                  }`}
                >
                  {checkedCount}/4{checkedCount === 4 ? ' ✓' : ''}
                </p>
              </div>
              <Checklist
                className="grid grid-cols-2 gap-x-3 gap-y-1.5"
                items={checklistItems}
                onChange={(id, checked) => {
                  if (!isPending) return
                  setChecks((prev) => ({ ...prev, [id]: checked }))
                }}
              />
              <FormField label="검토 메모">
                <Input
                  value={reviewMemo}
                  disabled={!isPending}
                  onChange={(e) => setReviewMemo(e.target.value)}
                  placeholder="특이사항을 입력하세요"
                />
              </FormField>
              {error ? <p className="text-sm text-danger">{error}</p> : null}
            </section>
          </div>
        )}
      </AdminActionDrawer>

      <ConfirmDialog
        open={approveOpen}
        title="가입을 승인할까요?"
        description={
          detail
            ? `사용자 상태 → 활성 · 계좌 상태 → 활성으로 각각 기록돼요.`
            : undefined
        }
        confirmLabel="승인 확정"
        error={error}
        onClose={() => setApproveOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await approve.mutateAsync()
            setApproveOpen(false)
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />

      <ActionDialog
        open={rejectOpen}
        title="가입 반려"
        description="사용자에게 안내될 반려 사유를 입력하세요."
        confirmLabel="반려 처리"
        danger
        reasonRequired
        reasonLabel="반려 사유"
        reasonPlaceholder="반려 사유 (5자 이상)"
        error={error}
        onClose={() => setRejectOpen(false)}
        onConfirm={async (reason) => {
          if (reason.trim().length < 5) {
            setError('반려 사유는 5자 이상 입력해 주세요.')
            throw new Error('reject reason too short')
          }
          setError('')
          try {
            await reject.mutateAsync(reason.trim())
            setRejectOpen(false)
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
}
