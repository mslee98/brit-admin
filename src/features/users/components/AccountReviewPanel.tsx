import {
  Badge,
  BankAccountStatusBadge,
  BentoCell,
  BentoGrid,
  DefinitionList,
  UserStatusBadge,
  WidgetCard,
} from '@/design-system'
import { approvalResultLabel } from '@/features/users/lib/userDisplay'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  AdminUserDetail,
  UserBankAccountStatus,
} from '@/shared/types/user'
import { Landmark } from 'lucide-react'
import { Link } from 'react-router-dom'

type Props = {
  user: AdminUserDetail
  bankStatus: UserBankAccountStatus
  bankName?: string | null
  accountNumberMasked?: string | null
}

/**
 * 가입 심사·계좌 자격 — 승인/반려 근거와 현재 계좌 상태를 한눈에.
 */
export function AccountReviewPanel({
  user,
  bankStatus,
  bankName,
  accountNumberMasked,
}: Props) {
  const hasAccount = Boolean(bankName || accountNumberMasked)
  const pending = user.status === 'PENDING'

  return (
    <BentoGrid>
      <BentoCell span={6}>
        <WidgetCard
          title="가입 심사"
          description="가입 승인·반려 결과와 근거예요. 처리는 가입 승인 화면에서 해요."
          action={
            pending ? (
              <Link
                to={`/users/approvals?review=${user.id}`}
                className="inline-flex h-8 items-center rounded-ds-sm bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover"
              >
                심사하기
              </Link>
            ) : (
              <Badge
                tone={
                  user.status === 'REJECTED'
                    ? 'danger'
                    : user.status === 'ACTIVE' || user.status === 'SUSPENDED'
                      ? 'success'
                      : 'neutral'
                }
              >
                {approvalResultLabel(user)}
              </Badge>
            )
          }
        >
          <DefinitionList
            dense
            items={[
              {
                label: '회원 상태',
                value: <UserStatusBadge status={user.status} />,
              },
              {
                label: '승인 결과',
                value: approvalResultLabel(user),
              },
              {
                label: '승인 관리자',
                value: user.approvedByUserId ?? '—',
              },
              {
                label: '승인 일시',
                value: formatDateTime(user.approvedAt),
              },
              {
                label: '반려 일시',
                value: formatDateTime(user.rejectedAt),
              },
              {
                label: '반려 사유',
                value: user.rejectionReason ?? '—',
              },
              {
                label: '외부 실명',
                value:
                  user.status === 'ACTIVE' || user.status === 'SUSPENDED'
                    ? '운영 확인 완료'
                    : '확인 필요',
              },
            ]}
          />
        </WidgetCard>
      </BentoCell>

      <BentoCell span={6}>
        <WidgetCard
          title="등록 계좌"
          description="거래·환전에 쓰는 출금 계좌예요."
          fill
        >
          {hasAccount ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-ds-sm border border-border bg-bg px-3 py-2.5">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-text-secondary"
                  aria-hidden
                >
                  <Landmark size={16} strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-text">
                    {bankName ?? '은행'}
                  </p>
                  <p className="truncate text-sm text-text-secondary">
                    {accountNumberMasked ?? '—'}
                  </p>
                </div>
                <BankAccountStatusBadge status={bankStatus} />
              </div>
              <DefinitionList
                dense
                items={[
                  { label: '예금주', value: user.name },
                  {
                    label: '계좌 상태',
                    value: <BankAccountStatusBadge status={bankStatus} />,
                  },
                  {
                    label: '변경 이력',
                    value: '계좌 변경 내역 연동 예정',
                  },
                ]}
              />
            </div>
          ) : (
            <p className="text-sm text-text-secondary">
              등록된 계좌가 없어요. 가입 심사 단계에서 확인하세요.
            </p>
          )}
        </WidgetCard>
      </BentoCell>

      <BentoCell span={12}>
        <WidgetCard
          title="운영자 체크"
          description="거래 자격 판단 전에 확인할 항목이에요."
        >
          <ul className="grid gap-2 sm:grid-cols-3">
            {[
              {
                ok: user.status === 'ACTIVE' || user.status === 'SUSPENDED',
                label: '가입 승인 완료',
              },
              {
                ok: bankStatus === 'ACTIVE',
                label: '계좌 정상',
              },
              {
                ok: !user.rejectionReason,
                label: '반려 이력 없음',
              },
            ].map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between rounded-ds-sm border border-border px-3 py-2 text-sm"
              >
                <span className="text-text-body">{item.label}</span>
                <Badge tone={item.ok ? 'success' : 'warning'}>
                  {item.ok ? 'OK' : '확인'}
                </Badge>
              </li>
            ))}
          </ul>
          {pending ? (
            <div className="mt-4">
              <Link
                to={`/users/approvals?review=${user.id}`}
                className="inline-flex h-9 items-center rounded-ds-sm bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-hover"
              >
                가입 승인에서 계속
              </Link>
            </div>
          ) : null}
        </WidgetCard>
      </BentoCell>
    </BentoGrid>
  )
}
