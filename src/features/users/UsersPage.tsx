import {
  AdminActionDrawer,
  BankAccountStatusBadge,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  FilterChip,
  FormField,
  FormStack,
  labelBankAccountStatus,
  labelUserStatus,
  labelWalletStatus,
  ListDetailLayout,
  ListError,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  StatusBadge,
  TableSkeleton,
  WalletStatusBadge,
} from '@/design-system'
import { userListProcessingReasons } from '@/features/users/lib/userDisplay'
import { UserSidePanel } from '@/features/users/panel/UserSidePanel'
import { usersApi } from '@/shared/api/users'
import { formatDateTime, formatPhone } from '@/shared/lib/utils'
import type {
  AdminUserListItem,
  UserBankAccountStatus,
  UserStatus,
  WalletStatus,
} from '@/shared/types/user'
import { useListParams } from '@/shared/hooks/useListParams'
import { useListSelection } from '@/shared/hooks/useListSelection'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

type StatusFilter = UserStatus | 'ALL'
type NeedActionFilter = 'ALL' | 'NEEDED' | 'NONE'

const PAGE_SIZE = 20

const LIST_DEFAULTS = {
  q: '',
  status: 'ALL',
  needAction: 'ALL',
  bankStatus: 'ALL',
  walletStatus: 'ALL',
  /** 사이드 패널로 연 사용자 — 필터·페이지를 유지한다 */
  selected: '',
}

export function UsersPage() {
  const list = useListParams(LIST_DEFAULTS)
  const q = list.values.q
  const status = list.values.status as StatusFilter
  const needAction = list.values.needAction as NeedActionFilter
  const bankStatus = list.values.bankStatus
  const walletStatus = list.values.walletStatus
  const page = list.page
  const [detailFilterOpen, setDetailFilterOpen] = useState(false)
  const setStatus = (v: StatusFilter) => list.set({ status: v })
  const setNeedAction = (v: NeedActionFilter) => list.set({ needAction: v })
  const setBankStatus = (v: string) => list.set({ bankStatus: v })
  const setWalletStatus = (v: string) => list.set({ walletStatus: v })

  const needsActionParam =
    needAction === 'NEEDED' ? true : needAction === 'NONE' ? false : undefined

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: [
      'users',
      q,
      status,
      page,
      bankStatus,
      walletStatus,
      needsActionParam,
    ],
    queryFn: () =>
      usersApi.search({
        q,
        status,
        page,
        size: PAGE_SIZE,
        bankStatus: bankStatus as UserBankAccountStatus | 'ALL',
        walletStatus: walletStatus as WalletStatus | 'ALL',
        needsAction: needsActionParam,
      }),
    placeholderData: keepPreviousData,
  })

  const rows = useMemo(() => data?.items ?? [], [data?.items])
  const total = data?.pagination.totalItems ?? 0

  /** 요약 카드는 현재 페이지 미리보기 (필터는 API) */

  const activeFilterChips = getActiveFilterChips({
    q,
    status,
    needAction,
    bankStatus,
    walletStatus,
  })

  /** 필터만 초기화한다 — 열려 있는 사용자 패널은 그대로 둔다 */
  function resetListFilters() {
    list.set({
      q: '',
      status: 'ALL',
      needAction: 'ALL',
      bankStatus: 'ALL',
      walletStatus: 'ALL',
    })
  }

  const selection = useListSelection({
    rows,
    rowKey: (r) => r.id,
    selected: list.values.selected,
    onChange: (key) => list.set({ selected: key }, { keepPage: true }),
  })
  const { selected: selectedId, selectedRow } = selection

  return (
    <ListDetailLayout
      panel={
        selectedId ? (
          <UserSidePanel
            key={selectedId}
            userId={selectedId}
            row={selectedRow}
            onClose={selection.close}
          />
        ) : null
      }
    >
      <div className="p-[var(--space-page)]">
        <PageHeader title="사용자 관리" />
        <FilterBar onReset={resetListFilters}>
          <SearchInput
            placeholder="이름, 닉네임, 로그인 ID, 전화"
            value={q}
            onSearch={(next) => list.set({ q: next })}
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter)
            }}
          >
            <option value="ALL">전체 상태</option>
            <option value="PENDING">승인대기</option>
            <option value="ACTIVE">활성</option>
            <option value="SUSPENDED">정지</option>
            <option value="REJECTED">반려</option>
            <option value="WITHDRAWN">탈퇴</option>
          </Select>
          <Select
            value={needAction}
            onChange={(e) => {
              setNeedAction(e.target.value as NeedActionFilter)
            }}
          >
            <option value="ALL">처리 필요 전체</option>
            <option value="NEEDED">처리 필요만</option>
            <option value="NONE">처리 필요 없음</option>
          </Select>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setDetailFilterOpen(true)}
          >
            상세 필터
          </Button>
        </FilterBar>
        {activeFilterChips.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {activeFilterChips.map((chip) => (
              <FilterChip key={chip} label={chip} />
            ))}
          </div>
        ) : null}
        {isLoading ? (
          <TableSkeleton />
        ) : isError ? (
          <ListError error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <DataTable<AdminUserListItem>
              rows={rows}
              rowKey={(r) => r.id}
              stale={isPlaceholderData}
              selectedKey={selectedId || undefined}
              keyboardNav
              onRowClick={(r) => selection.open(r.id)}
              empty={<EmptyState title="조건에 맞는 사용자가 없어요" />}
              columns={[
                {
                  key: 'name',
                  header: '사용자',
                  render: (r) => (
                    <div>
                      <p className="font-semibold text-text">{r.name}</p>
                      <p className="text-sm text-text-tertiary">
                        {r.nickname ? `@${r.nickname}` : r.loginId}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'phone',
                  header: '휴대전화',
                  className: 'whitespace-nowrap',
                  render: (r) => formatPhone(r.phoneE164),
                },
                {
                  key: 'status',
                  header: '사용자 상태',
                  render: (r) => <StatusBadge kind="user" value={r.status} />,
                },
                {
                  key: 'bankStatus',
                  hideWhenNarrow: true,
                  header: '계좌 상태',
                  render: (r) =>
                    r.bankStatus ? (
                      <div className="space-y-0.5">
                        <BankAccountStatusBadge status={r.bankStatus} />
                        {r.pendingBankAccountChange ? (
                          <p className="text-xs text-warning">변경 대기</p>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-sm text-text-tertiary">—</span>
                    ),
                },
                {
                  key: 'walletStatus',
                  hideWhenNarrow: true,
                  header: '지갑',
                  render: (r) => <WalletStatusBadge status={r.walletStatus} />,
                },
                {
                  key: 'submitted',
                  hideWhenNarrow: true,
                  header: '최근 로그인',
                  render: (r) => (
                    <span className="text-text-secondary">
                      {formatDateTime(r.lastLoginAt)}
                    </span>
                  ),
                },
                {
                  key: 'needAction',
                  header: '처리 필요',
                  render: (r) => {
                    const reasons = userListProcessingReasons(r)
                    return reasons.length ? (
                      <span className="text-sm text-warning">
                        {reasons.join(', ')}
                      </span>
                    ) : (
                      <span className="text-sm text-text-tertiary">없음</span>
                    )
                  },
                },
              ]}
            />
            <Pagination
              page={page}
              size={PAGE_SIZE}
              total={total}
              onPageChange={list.setPage}
            />
          </>
        )}
        <AdminActionDrawer
          open={detailFilterOpen}
          title="상세 필터"
          size="sm"
          onClose={() => setDetailFilterOpen(false)}
          footer={
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  list.set({ bankStatus: 'ALL', walletStatus: 'ALL' })
                }
              >
                초기화
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setDetailFilterOpen(false)
                }}
              >
                적용
              </Button>
            </div>
          }
        >
          <FormStack gap="3">
            <FormField label="계좌 상태">
              <Select
                value={bankStatus}
                onChange={(e) => {
                  setBankStatus(e.target.value)
                }}
              >
                <option value="ALL">전체</option>
                <option value="PENDING_APPROVAL">승인대기</option>
                <option value="ACTIVE">활성</option>
                <option value="SUSPENDED">정지</option>
                <option value="REJECTED">반려</option>
              </Select>
            </FormField>
            <FormField label="지갑 상태">
              <Select
                value={walletStatus}
                onChange={(e) => {
                  setWalletStatus(e.target.value)
                }}
              >
                <option value="ALL">전체</option>
                <option value="NORMAL">정상</option>
                <option value="LOCKED">잠금</option>
                <option value="RESTRICTED">제한</option>
              </Select>
            </FormField>
          </FormStack>
        </AdminActionDrawer>
      </div>
    </ListDetailLayout>
  )
}


function getActiveFilterChips({
  q,
  status,
  needAction,
  bankStatus,
  walletStatus,
}: {
  q: string
  status: StatusFilter
  needAction: NeedActionFilter
  bankStatus: string
  walletStatus: string
}) {
  const chips: string[] = []
  if (q.trim()) chips.push(`검색: ${q.trim()}`)
  if (status !== 'ALL') chips.push(`사용자 상태: ${labelUserStatus(status)}`)
  if (needAction === 'NEEDED') chips.push('처리 필요: 예')
  if (needAction === 'NONE') chips.push('처리 필요: 아니오')
  if (bankStatus !== 'ALL') {
    chips.push(
      `계좌 상태: ${labelBankAccountStatus(bankStatus as UserBankAccountStatus)}`,
    )
  }
  if (walletStatus !== 'ALL') {
    chips.push(`지갑 상태: ${labelWalletStatus(walletStatus as WalletStatus)}`)
  }
  return chips
}
