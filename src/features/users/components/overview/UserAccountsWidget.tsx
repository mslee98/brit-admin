import {
  BankAccountStatusBadge,
  EmptyState,
  WidgetCard,
} from '@/design-system'
import type { UserBankAccountStatus, UserOpsSnapshot } from '@/shared/types/user'
import { Landmark } from 'lucide-react'
import { formatAccountNumber } from '@/shared/lib/utils'

type Props = {
  bankStatus: UserBankAccountStatus
  opsSnapshot?: UserOpsSnapshot
  onGoAccountReview: () => void
}

export function UserAccountsWidget({
  bankStatus,
  opsSnapshot,
  onGoAccountReview,
}: Props) {
  const bankName = opsSnapshot?.bankName
  const accountNumber = opsSnapshot ? formatAccountNumber(opsSnapshot) : null
  const hasAccount = Boolean(bankName || opsSnapshot?.accountNumberMasked)

  return (
    <WidgetCard
      title="등록 계좌"
      fill
      action={
        <button
          type="button"
          onClick={onGoAccountReview}
          className="text-sm font-medium text-brand hover:underline"
        >
          계좌 관리
        </button>
      }
    >
      {hasAccount ? (
        <ul className="space-y-2">
          <li className="flex items-center gap-3 rounded-ds-sm border border-border bg-bg px-3 py-2.5">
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
                {accountNumber ?? '—'}
              </p>
            </div>
            <BankAccountStatusBadge status={bankStatus} />
          </li>
        </ul>
      ) : (
        <EmptyState
          title="등록된 계좌 없음"
          description="계좌·심사 탭에서 상태를 확인하세요."
          actionLabel="계좌·심사"
          onAction={onGoAccountReview}
        />
      )}
    </WidgetCard>
  )
}
