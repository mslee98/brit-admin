import {
  AdminActionDrawer,
  BankAccountStatusBadge,
  Button,
  DataNotice,
  DataTable,
  FilterBar,
  FormField,
  FormStack,
  Input,
  LinkCell,
  PageHeader,
  Pagination,
  SampleBadge,
  Select,
  StatusBadge,
  SummaryMetricCard,
} from '@/design-system'
import {
  deriveBankStatus,
  deriveWalletStatus,
  processingReasonsFromUserStatus,
} from '@/features/users/lib/userDisplay'
import { usersApi } from '@/shared/api/users'
import { formatDateTime, maskPhone } from '@/shared/lib/utils'
import type { AdminUserListItem, UserStatus } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type StatusFilter = UserStatus | 'ALL'
type NeedActionFilter = 'ALL' | 'NEEDED' | 'NONE'

const PAGE_SIZE = 20

export function UsersPage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [needAction, setNeedAction] = useState<NeedActionFilter>('ALL')
  const [page, setPage] = useState(1)
  const [detailFilterOpen, setDetailFilterOpen] = useState(false)
  const [bankStatus, setBankStatus] = useState('ALL')
  const [walletStatus, setWalletStatus] = useState('ALL')
  const [pinLocked, setPinLocked] = useState('ALL')

  const { data, isLoading } = useQuery({
    queryKey: ['users', q, status, page],
    queryFn: () => usersApi.search({ q, status, page, size: PAGE_SIZE }),
  })

  const rawRows = useMemo(() => data?.items ?? [], [data?.items])
  const rows = useMemo(
    () =>
      rawRows.filter((row) => {
        const needsAction = getProcessingReasons(row).length > 0
        if (needAction === 'NEEDED' && !needsAction) return false
        if (needAction === 'NONE' && needsAction) return false

        if (bankStatus !== 'ALL' && deriveBankStatus(row.status) !== bankStatus)
          return false
        if (
          walletStatus !== 'ALL' &&
          deriveWalletStatus(row.status) !== walletStatus
        )
          return false
        if (pinLocked !== 'ALL') {
          const locked = row.status === 'SUSPENDED'
          if (pinLocked === 'LOCKED' && !locked) return false
          if (pinLocked === 'UNLOCKED' && locked) return false
        }
        return true
      }),
    [rawRows, needAction, bankStatus, walletStatus, pinLocked],
  )
  const total = data?.pagination.totalItems ?? 0
  const counts = useMemo(() => {
    const totalCount = rawRows.length
    const activeCount = rawRows.filter((u) => u.status === 'ACTIVE').length
    const suspendedCount = rawRows.filter((u) => u.status === 'SUSPENDED').length
    const processingCount = rawRows.filter(
      (u) => getProcessingReasons(u).length > 0,
    ).length
    return { totalCount, activeCount, suspendedCount, processingCount }
  }, [rawRows])

  const activeFilterChips = getActiveFilterChips({
    q,
    status,
    needAction,
    bankStatus,
    walletStatus,
    pinLocked,
  })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="사용자 관리"
        description="가입·상태·계좌·거래 현황을 조회하고 운영 조치를 처리합니다."
        actions={
          <>
            <Button variant="secondary" size="sm">
              내보내기
            </Button>
            <Button variant="secondary" size="sm">
              컬럼 설정
            </Button>
          </>
        }
      />
      <DataNotice>
        요약 숫자는 <strong className="font-medium text-text">현재 페이지</strong> 기준입니다.
        Coin·거래·분쟁 컬럼은 운영 API 연동 전이므로 표시하지 않습니다.
      </DataNotice>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SummaryMetricCard
          label="전체 사용자"
          value={counts.totalCount}
          hint="현재 페이지"
          selected={status === 'ALL'}
          onClick={() => setStatus('ALL')}
        />
        <SummaryMetricCard
          label="ACTIVE 사용자"
          value={counts.activeCount}
          hint="현재 페이지"
          selected={status === 'ACTIVE'}
          onClick={() => setStatus('ACTIVE')}
        />
        <SummaryMetricCard
          label="SUSPENDED 사용자"
          value={counts.suspendedCount}
          hint="현재 페이지"
          selected={status === 'SUSPENDED'}
          onClick={() => setStatus('SUSPENDED')}
        />
        <SummaryMetricCard
          label="처리 필요 사용자"
          value={counts.processingCount}
          hint="현재 페이지"
          selected={needAction === 'NEEDED'}
          onClick={() => setNeedAction('NEEDED')}
        />
      </div>
      <FilterBar
        onReset={() => {
          setQ('')
          setStatus('ALL')
          setNeedAction('ALL')
          setBankStatus('ALL')
          setWalletStatus('ALL')
          setPinLocked('ALL')
          setPage(1)
        }}
      >
        <Input
          placeholder="이름, 닉네임, 로그인 ID, 전화"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
          className="max-w-xs"
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusFilter)
            setPage(1)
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
            setPage(1)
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
            <span
              key={chip}
              className="inline-flex h-8 items-center rounded-full border border-border px-3 text-sm text-text-secondary"
            >
              {chip}
            </span>
          ))}
        </div>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      ) : (
        <>
          <DataTable<AdminUserListItem>
            rows={rows}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/users/${r.id}`)}
            columns={[
              {
                key: 'name',
                header: '사용자',
                render: (r) => (
                  <div>
                    <LinkCell
                      to={`/users/${r.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {r.name}
                    </LinkCell>
                    <p className="text-sm text-text-tertiary">
                      {r.nickname ? `@${r.nickname}` : r.loginId}
                    </p>
                  </div>
                ),
              },
              {
                key: 'phone',
                header: '휴대전화',
                render: (r) => maskPhone(r.phoneE164),
              },
              {
                key: 'status',
                header: '사용자 상태',
                render: (r) => <StatusBadge kind="user" value={r.status} />,
              },
              {
                key: 'bankStatus',
                header: '계좌 상태',
                render: (r) => (
                  <BankAccountStatusBadge status={deriveBankStatus(r.status)} />
                ),
              },
              {
                key: 'coin',
                header: '보유 Coin',
                render: () => <PendingOpsCell />,
              },
              {
                key: 'trades',
                header: '진행 거래',
                render: (r) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto px-0 text-brand hover:bg-transparent hover:underline"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/users/${r.id}?tab=orders`)
                    }}
                  >
                    상세
                  </Button>
                ),
              },
              {
                key: 'disputes',
                header: '분쟁',
                render: (r) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto px-0 text-brand hover:bg-transparent hover:underline"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/users/${r.id}?tab=disputes`)
                    }}
                  >
                    상세
                  </Button>
                ),
              },
              {
                key: 'submitted',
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
                  const reasons = getProcessingReasons(r)
                  return reasons.length ? (
                    <span className="text-sm text-warning">
                      {reasons.join(', ')}
                    </span>
                  ) : (
                    <span className="text-sm text-text-tertiary">없음</span>
                  )
                },
              },
              {
                key: 'more',
                header: '더보기',
                render: (r) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/users/${r.id}`)
                    }}
                  >
                    작업 보기
                  </Button>
                ),
              },
            ]}
          />
          <Pagination
            page={page}
            size={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
      <AdminActionDrawer
        open={detailFilterOpen}
        title="상세 필터"
        description="자주 쓰는 조건 외 상세 조건을 설정합니다."
        size="sm"
        onClose={() => setDetailFilterOpen(false)}
        footer={
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setBankStatus('ALL')
                setWalletStatus('ALL')
                setPinLocked('ALL')
              }}
            >
              초기화
            </Button>
            <Button size="sm" onClick={() => setDetailFilterOpen(false)}>
              결과 {rows.length}명 보기
            </Button>
          </div>
        }
      >
        <FormStack gap="3">
          <FormField label="계좌 상태">
            <Select
              value={bankStatus}
              onChange={(e) => setBankStatus(e.target.value)}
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
              onChange={(e) => setWalletStatus(e.target.value)}
            >
              <option value="ALL">전체</option>
              <option value="NORMAL">정상</option>
              <option value="LOCKED">잠금</option>
              <option value="RESTRICTED">제한</option>
            </Select>
          </FormField>
          <FormField label="정지(세션 제한) 여부">
            <Select
              value={pinLocked}
              onChange={(e) => setPinLocked(e.target.value)}
            >
              <option value="ALL">전체</option>
              <option value="LOCKED">정지</option>
              <option value="UNLOCKED">정상</option>
            </Select>
          </FormField>
        </FormStack>
      </AdminActionDrawer>
    </div>
  )
}

function PendingOpsCell() {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-text-tertiary">
      —
      <SampleBadge>미연동</SampleBadge>
    </span>
  )
}

function getProcessingReasons(row: AdminUserListItem): string[] {
  return processingReasonsFromUserStatus(row.status, {
    walletStatus: deriveWalletStatus(row.status),
  })
}

function getActiveFilterChips({
  q,
  status,
  needAction,
  bankStatus,
  walletStatus,
  pinLocked,
}: {
  q: string
  status: StatusFilter
  needAction: NeedActionFilter
  bankStatus: string
  walletStatus: string
  pinLocked: string
}) {
  const chips: string[] = []
  if (q.trim()) chips.push(`검색: ${q.trim()}`)
  if (status !== 'ALL') chips.push(`사용자 상태: ${status}`)
  if (needAction === 'NEEDED') chips.push('처리 필요: 예')
  if (needAction === 'NONE') chips.push('처리 필요: 아니오')
  if (bankStatus !== 'ALL') chips.push(`계좌 상태: ${bankStatus}`)
  if (walletStatus !== 'ALL') chips.push(`지갑 상태: ${walletStatus}`)
  if (pinLocked !== 'ALL')
    chips.push(`정지: ${pinLocked === 'LOCKED' ? '예' : '아니오'}`)
  return chips
}
