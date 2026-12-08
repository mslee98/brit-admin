import {
  Badge,
  Button,
  CheckboxField,
  Checklist,
  CompareList,
  ConfirmDialog,
  DefinitionList,
  FormField,
  Input,
  OutcomeNotice,
  RelativeTime,
  Textarea,
  useToast,
} from '@/design-system'
import {
  reviewWorkLabel,
  reviewWorkTone,
} from '@/features/users/lib/userDisplay'
import { formatApiError } from '@/shared/api/types'
import { approvalsApi, getBankDisplayName } from '@/shared/api/users'
import { formatAccountNumber, formatDateTime, formatPhone, formatResidentNumber } from '@/shared/lib/utils'
import type { UserApprovalDetail } from '@/shared/types/user'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type ReactNode } from 'react'

const EXTERNAL_AUTH_URL = import.meta.env.VITE_EXTERNAL_IDENTITY_URL as
  | string
  | undefined

const REJECT_REASON_MIN = 5
const LONG_WAIT_MINUTES = 60

type Step = 'view' | 'reject'

/** 사이드 패널·Drawer 어느 쪽에 넣어도 같은 내용이 되도록 조각으로 넘긴다. */
export type RegistrationReviewFrame = {
  loading: boolean
  title: ReactNode
  meta: ReactNode
  body: ReactNode
  footer: ReactNode
  footerHint: ReactNode
  /** 작업(반려) 단계에서만 — 보기로 돌아간다 */
  onBack?: () => void
  /** 확인 창 — 프레임 바깥에 렌더한다 */
  dialogs: ReactNode
}

type Props = {
  userId: string
  /** 승인·반려가 끝난 뒤 (목록 갱신 후). 다음 건 열기·닫기는 호출한 쪽이 정한다 */
  onCompleted?: (result: 'approved' | 'rejected') => void
  children: (frame: RegistrationReviewFrame) => ReactNode
}

/**
 * 가입 심사 1건 — 보기(근거·체크) → 반려 단계(사유) → 확인 창.
 * 상태는 userId마다 새로 시작하도록 호출하는 쪽에서 `key={userId}`를 준다.
 */
export function RegistrationReview({ userId, onCompleted, children }: Props) {
  const queryClient = useQueryClient()
  const { push: toast } = useToast()
  const [step, setStep] = useState<Step>('view')
  const [checks, setChecks] = useState({
    identity: false,
    phone: false,
    bank: false,
    holder: false,
  })
  const [externalVerified, setExternalVerified] = useState(false)
  const [reviewMemo, setReviewMemo] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  const { data: detail, isLoading, isError, error: loadError } = useQuery({
    queryKey: ['approval', userId],
    queryFn: () => approvalsApi.getDetail(userId),
  })

  const isPending = detail?.status === 'PENDING'
  const ba = detail?.bankAccount ?? null
  const holderMatch =
    Boolean(ba && detail) && ba!.holderName.trim() === detail!.name.trim()
  const checkedCount = Object.values(checks).filter(Boolean).length

  const reviewIssues = useMemo(() => {
    const issues: string[] = []
    if (!detail || !isPending) return issues
    if (!ba) issues.push('계좌 정보가 없어요.')
    if (ba && !holderMatch) issues.push('예금주가 신청자 이름과 달라요.')
    if (!EXTERNAL_AUTH_URL) issues.push('외부 실명인증 사이트가 설정되지 않았어요.')
    else if (!externalVerified) issues.push('외부 실명인증 결과를 아직 확인하지 않았어요.')
    return issues
  }, [detail, isPending, ba, holderMatch, externalVerified])

  const canApprove =
    isPending &&
    externalVerified &&
    checkedCount === 4 &&
    Boolean(ba) &&
    holderMatch
  const rejectReasonValid = rejectReason.trim().length >= REJECT_REASON_MIN

  async function invalidate() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['approvals'] }),
      queryClient.invalidateQueries({ queryKey: ['users'] }),
      queryClient.invalidateQueries({ queryKey: ['work-queue'] }),
      queryClient.invalidateQueries({ queryKey: ['ops-summary'] }),
      queryClient.invalidateQueries({ queryKey: ['approval', userId] }),
      queryClient.invalidateQueries({ queryKey: ['user', userId] }),
    ])
  }

  const checkFlags = {
    identityChecked: checks.identity,
    phoneChecked: checks.phone,
    bankAccountChecked: checks.bank,
    holderNameMatched: checks.holder,
  }

  const approve = useMutation({
    mutationFn: () =>
      approvalsApi.approve(userId, {
        ...checkFlags,
        reviewReason: [
          reviewMemo.trim() || null,
          externalVerified ? '외부 실명인증 결과 확인 완료' : null,
        ]
          .filter(Boolean)
          .join(' / '),
      }),
  })

  const reject = useMutation({
    mutationFn: () =>
      approvalsApi.reject(userId, {
        ...checkFlags,
        rejectionReason: rejectReason.trim(),
      }),
  })

  const title = detail?.name ?? '가입 심사'
  const meta = detail ? (
    <>
      <Badge tone={reviewWorkTone(detail.status)}>
        {reviewWorkLabel(detail.status)}
      </Badge>
      {isPending ? (
        <span className="text-sm text-text-tertiary">
          대기{' '}
          <RelativeTime
            iso={detail.registrationSubmittedAt}
            warnAfterMinutes={LONG_WAIT_MINUTES}
            overAfterMinutes={LONG_WAIT_MINUTES * 4}
          />
        </span>
      ) : null}
    </>
  ) : null

  let body: ReactNode
  let footer: ReactNode = null
  let footerHint: ReactNode = null

  if (isLoading) {
    body = <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
  } else if (isError || !detail) {
    body = (
      <p className="text-sm text-danger">
        신청 정보를 불러오지 못했어요. {formatApiError(loadError)}
      </p>
    )
  } else if (step === 'reject') {
    body = (
      <RejectStep
        detail={detail}
        reason={rejectReason}
        onReasonChange={setRejectReason}
      />
    )
    footerHint = <span>반려 사유는 {REJECT_REASON_MIN}자 이상</span>
    footer = (
      <Button
        variant="danger"
        size="lg"
        disabled={!rejectReasonValid || reject.isPending}
        onClick={() => {
          setError('')
          setRejectConfirmOpen(true)
        }}
      >
        반려 확인
      </Button>
    )
  } else {
    body = (
      <ViewStep
        detail={detail}
        isPending={isPending}
        holderMatch={holderMatch}
        reviewIssues={reviewIssues}
        checks={checks}
        onCheck={(id, checked) =>
          setChecks((prev) => ({ ...prev, [id]: checked }))
        }
        checkedCount={checkedCount}
        externalVerified={externalVerified}
        onExternalVerified={setExternalVerified}
        reviewMemo={reviewMemo}
        onReviewMemo={setReviewMemo}
      />
    )
    if (isPending) {
      footerHint = canApprove ? (
        <span className="text-success">승인할 준비가 됐어요</span>
      ) : (
        <span>
          체크 {checkedCount}/4 · 실명인증 {externalVerified ? '확인' : '미확인'}
        </span>
      )
      footer = (
        <>
          <Button
            variant="dangerWeak"
            size="lg"
            onClick={() => {
              setError('')
              setStep('reject')
            }}
          >
            반려
          </Button>
          <Button
            size="lg"
            disabled={!canApprove || approve.isPending}
            onClick={() => {
              setError('')
              setApproveOpen(true)
            }}
          >
            승인
          </Button>
        </>
      )
    } else {
      footerHint = <span>심사가 끝난 건이에요. 조회만 할 수 있어요.</span>
    }
  }

  const dialogs = (
    <>
      <ConfirmDialog
        open={approveOpen}
        title="가입을 승인할까요?"
        description={detail ? `${detail.name} · ${detail.loginId}` : undefined}
        confirmLabel="승인"
        outcomes={[
          '사용자 상태가 활성으로 바뀌어요.',
          '신청한 계좌가 출금 계좌로 등록돼요.',
        ]}
        error={error}
        onClose={() => setApproveOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await approve.mutateAsync()
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
          await invalidate()
          toast('가입을 승인했어요.')
          onCompleted?.('approved')
        }}
      />
      <ConfirmDialog
        open={rejectConfirmOpen}
        title="가입을 반려할까요?"
        description={detail ? `${detail.name} · ${detail.loginId}` : undefined}
        confirmLabel="반려"
        danger
        outcomes={[
          '사용자 상태가 반려로 바뀌어요.',
          `입력한 사유가 사용자에게 안내돼요: "${rejectReason.trim()}"`,
        ]}
        error={error}
        onClose={() => setRejectConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            await reject.mutateAsync()
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
          await invalidate()
          toast('가입을 반려했어요.', 'neutral')
          onCompleted?.('rejected')
        }}
      />
    </>
  )

  return children({
    loading: isLoading,
    title,
    meta,
    body,
    footer,
    footerHint,
    onBack: step === 'reject' ? () => setStep('view') : undefined,
    dialogs,
  })
}

function Section({
  title,
  aside,
  children,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="border-t border-border pt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-body-lg font-bold text-text">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

function ViewStep({
  detail,
  isPending,
  holderMatch,
  reviewIssues,
  checks,
  onCheck,
  checkedCount,
  externalVerified,
  onExternalVerified,
  reviewMemo,
  onReviewMemo,
}: {
  detail: UserApprovalDetail
  isPending: boolean
  holderMatch: boolean
  reviewIssues: string[]
  checks: { identity: boolean; phone: boolean; bank: boolean; holder: boolean }
  onCheck: (id: string, checked: boolean) => void
  checkedCount: number
  externalVerified: boolean
  onExternalVerified: (checked: boolean) => void
  reviewMemo: string
  onReviewMemo: (value: string) => void
}) {
  const ba = detail.bankAccount
  return (
    <div className="flex flex-col gap-5">
      {reviewIssues.length > 0 ? (
        <OutcomeNotice
          tone="warning"
          title="승인 전에 확인하세요"
          items={reviewIssues}
        />
      ) : null}

      <Section title="계좌 대조">
        {ba ? (
          <CompareList
            submittedLabel="신청"
            referenceLabel="기준"
            rows={[
              {
                label: '예금주',
                submitted: ba.holderName,
                reference: `신청자 ${detail.name}`,
                result: holderMatch ? 'match' : 'mismatch',
              },
              {
                label: '계좌',
                submitted: `${getBankDisplayName(ba.bankCode)} ${formatAccountNumber(ba)}`,
                reference: '—',
              },
            ]}
          />
        ) : (
          <p className="text-sm text-danger">계좌 정보가 없어요.</p>
        )}
      </Section>

      <Section title="신청자">
        <DefinitionList
          dense
          items={[
            { label: '로그인 ID', value: detail.loginId },
            { label: '닉네임', value: detail.nickname ?? '—' },
            { label: '생년월일', value: detail.birthDate },
            { label: '성별', value: detail.genderCode === 'M' ? '남' : '여' },
            { label: '휴대전화', value: formatPhone(detail.phoneE164) },
            { label: '통신사', value: detail.mobileCarrier },
            {
              label: '주민번호',
              value: formatResidentNumber(detail),
            },
            {
              label: '신청 시각',
              value: formatDateTime(detail.registrationSubmittedAt),
            },
          ]}
        />
      </Section>

      <Section
        title="외부 실명인증"
        aside={
          <Badge tone={externalVerified ? 'success' : 'warning'}>
            {externalVerified ? '확인 완료' : '확인 필요'}
          </Badge>
        }
      >
        <div className="flex flex-col gap-2">
          {EXTERNAL_AUTH_URL ? (
            <a
              href={EXTERNAL_AUTH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-brand hover:underline"
            >
              외부 인증 사이트 열기 ↗
            </a>
          ) : (
            <p className="text-sm text-text-tertiary">
              외부 인증 사이트가 설정되지 않았어요.
            </p>
          )}
          <CheckboxField
            label="외부 인증 결과를 확인했어요"
            checked={externalVerified}
            onChange={onExternalVerified}
            disabled={!isPending}
          />
        </div>
      </Section>

      <Section
        title="승인 체크"
        aside={
          <span
            className={
              checkedCount === 4
                ? 'text-sm font-semibold text-success'
                : 'text-sm text-text-secondary'
            }
          >
            {checkedCount}/4
          </span>
        }
      >
        <Checklist
          className="grid grid-cols-2 gap-x-3 gap-y-2"
          items={[
            { id: 'identity', label: '신원 확인', checked: checks.identity },
            { id: 'bank', label: '계좌 정보 확인', checked: checks.bank },
            { id: 'phone', label: '전화번호 확인', checked: checks.phone },
            { id: 'holder', label: '예금주명 일치', checked: checks.holder },
          ]}
          onChange={(id, checked) => {
            if (isPending) onCheck(id, checked)
          }}
        />
        <div className="mt-3">
          <FormField label="검토 메모">
            <Input
              value={reviewMemo}
              disabled={!isPending}
              onChange={(e) => onReviewMemo(e.target.value)}
              placeholder="특이사항이 있으면 적어 주세요"
            />
          </FormField>
        </div>
      </Section>
    </div>
  )
}

function RejectStep({
  detail,
  reason,
  onReasonChange,
}: {
  detail: UserApprovalDetail
  reason: string
  onReasonChange: (value: string) => void
}) {
  const trimmed = reason.trim()
  return (
    <div className="flex flex-col gap-5">
      <OutcomeNotice
        tone="danger"
        title="반려하면"
        items={[
          `${detail.name}님의 사용자 상태가 반려로 바뀌어요.`,
          '아래 사유가 사용자에게 안내돼요. 내부 용어 대신 사용자가 이해할 말로 적어 주세요.',
        ]}
      />
      <FormField
        label="반려 사유"
        error={
          trimmed.length > 0 && trimmed.length < REJECT_REASON_MIN
            ? `${REJECT_REASON_MIN}자 이상 입력해 주세요.`
            : undefined
        }
      >
        <Textarea
          rows={4}
          autoFocus
          value={reason}
          placeholder="예: 신청한 계좌의 예금주가 본인 이름과 달라요. 본인 명의 계좌로 다시 신청해 주세요."
          onChange={(e) => onReasonChange(e.target.value)}
        />
      </FormField>
    </div>
  )
}
