import {
  Badge,
  BankAccountStatusBadge,
  BentoCell,
  BentoGrid,
  Button,
  DefinitionList,
  UserStatusBadge,
  WidgetCard,
} from '@/design-system'
import { BankAccountChangeDrawer } from '@/features/users/drawers/BankAccountChangeDrawer'
import { bankChangeLabels } from '@/features/users/lib/bankCopy'
import { approvalResultLabel } from '@/features/users/lib/userDisplay'
import { formatAccountNumber, formatDateTime } from '@/shared/lib/utils'
import type {
  AdminBankAccountSummary,
  AdminUserDetail,
  UserOpsSnapshot,
} from '@/shared/types/user'
import { Landmark } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  user: AdminUserDetail
  opsSnapshot?: UserOpsSnapshot
  onChanged?: () => Promise<void>
}

function AccountCard({
  title,
  description,
  account,
  emptyLabel,
  actions,
}: {
  title: string
  description: string
  account: AdminBankAccountSummary | null | undefined
  emptyLabel: string
  actions?: ReactNode
}) {
  return (
    <WidgetCard title={title} description={description} action={actions} fill>
      {account ? (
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
                {account.bankName ?? account.bankCode}
              </p>
              <p className="truncate text-sm text-text-secondary">
                {formatAccountNumber(account)}
              </p>
            </div>
            <BankAccountStatusBadge status={account.status} />
          </div>
          <DefinitionList
            dense
            items={[
              {
                label: '예금주',
                value: account.holderName ?? '—',
              },
              {
                label: '신청·등록',
                value: formatDateTime(account.requestedAt),
              },
            ]}
          />
        </div>
      ) : (
        <p className="text-sm text-text-secondary">{emptyLabel}</p>
      )}
    </WidgetCard>
  )
}

/**
 * 가입 심사·계좌 자격 — ACTIVE vs PENDING 변경 신청을 한눈에.
 */
export function AccountReviewPanel({ user, opsSnapshot, onChanged }: Props) {
  const joinPending = user.status === 'PENDING'
  const active = opsSnapshot?.activeBankAccount ?? null
  const pendingChange = opsSnapshot?.pendingBankAccount ?? null
  const [drawerMode, setDrawerMode] = useState<'approve' | 'reject' | null>(
    null,
  )

  const bankOk = Boolean(active) && !pendingChange

  return (
    <>
      <BentoGrid>
        <BentoCell span={6}>
          <WidgetCard
            title="가입 심사"
            description="가입 승인·반려 결과와 근거예요. 처리는 가입 승인 화면에서 해요."
            action={
              joinPending ? (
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
              ]}
            />
          </WidgetCard>
        </BentoCell>

        <BentoCell span={6}>
          <AccountCard
            title={bankChangeLabels.labelActive}
            description="거래·환전에 쓰는 출금 계좌예요."
            account={active}
            emptyLabel={bankChangeLabels.noActive}
          />
        </BentoCell>

        <BentoCell span={12}>
          <AccountCard
            title={bankChangeLabels.labelPending}
            description="ACTIVE 사용자가 신청한 계좌 변경이에요."
            account={pendingChange}
            emptyLabel={bankChangeLabels.noPending}
            actions={
              pendingChange ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setDrawerMode('approve')}
                  >
                    {bankChangeLabels.approveCta}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setDrawerMode('reject')}
                  >
                    {bankChangeLabels.rejectCta}
                  </Button>
                </div>
              ) : undefined
            }
          />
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
                  ok: bankOk,
                  label: pendingChange
                    ? '계좌 변경 심사 필요'
                    : '계좌 정상',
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
                  <Badge
                    tone={
                      item.label === '계좌 변경 심사 필요'
                        ? 'warning'
                        : item.ok
                          ? 'success'
                          : 'warning'
                    }
                  >
                    {item.label === '계좌 변경 심사 필요'
                      ? '확인'
                      : item.ok
                        ? 'OK'
                        : '확인'}
                  </Badge>
                </li>
              ))}
            </ul>
            {joinPending ? (
              <div className="mt-4">
                <Link
                  to={`/users/approvals?review=${user.id}`}
                  className="inline-flex h-9 items-center rounded-ds-sm bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-hover"
                >
                  가입 승인에서 계속
                </Link>
              </div>
            ) : null}
            {pendingChange ? (
              <div className="mt-4">
                <Link
                  to="/users/bank-changes"
                  className="text-sm font-medium text-brand hover:underline"
                >
                  계좌 변경 대기 목록
                </Link>
              </div>
            ) : null}
          </WidgetCard>
        </BentoCell>
      </BentoGrid>

      {pendingChange && drawerMode ? (
        <BankAccountChangeDrawer
          open
          mode={drawerMode}
          userId={user.id}
          pendingAccount={pendingChange}
          activeAccount={active}
          onClose={() => setDrawerMode(null)}
          onDone={onChanged}
        />
      ) : null}
    </>
  )
}
