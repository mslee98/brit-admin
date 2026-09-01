import {
  BankAccountStatusBadge,
  DefinitionList,
  Section,
  Surface,
  UserStatusBadge,
} from '@/design-system'
import { approvalResultLabel } from '@/features/users/lib/userDisplay'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  AdminUserDetail,
  UserBankAccountStatus,
} from '@/shared/types/user'
import { Link } from 'react-router-dom'

type Props = {
  user: AdminUserDetail
  bankStatus: UserBankAccountStatus
  bankName?: string | null
  accountNumberMasked?: string | null
}

export function AccountReviewPanel({
  user,
  bankStatus,
  bankName,
  accountNumberMasked,
}: Props) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Surface>
        <Section
          title="가입 승인 이력"
          description="조회 전용입니다. 처리는 가입 승인 Drawer에서 진행합니다."
        >
          <DefinitionList
            items={[
              { label: '가입 승인 결과', value: approvalResultLabel(user) },
              {
                label: '사용자 상태',
                value: <UserStatusBadge status={user.status} />,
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
                label: '외부 실명 확인',
                value:
                  user.status === 'ACTIVE' || user.status === 'SUSPENDED'
                    ? '운영 확인 완료(기록)'
                    : '확인 필요',
              },
            ]}
          />
          {user.status === 'PENDING' ? (
            <Link
              to={`/users/approvals?review=${user.id}`}
              className="mt-4 inline-flex h-9 items-center rounded-ds-sm bg-brand px-3.5 text-sm font-medium text-white hover:bg-brand-hover"
            >
              가입 승인에서 심사
            </Link>
          ) : null}
        </Section>
      </Surface>
      <Surface>
        <Section title="계좌 정보">
          <DefinitionList
            items={[
              {
                label: '현재 계좌 상태',
                value: <BankAccountStatusBadge status={bankStatus} />,
              },
              {
                label: '은행',
                value: bankName ?? '—',
              },
              {
                label: '계좌번호',
                value: accountNumberMasked ?? '—',
              },
              {
                label: '계좌 변경 이력',
                value: '전용 원장 연동 예정',
              },
            ]}
          />
        </Section>
      </Surface>
    </div>
  )
}
