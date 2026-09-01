import {
  BackLink,
  DataNotice,
  EmptyState,
  OutcomeNotice,
  SampleBadge,
  Tabs,
} from '@/design-system'
import { AccountReviewPanel } from '@/features/users/components/AccountReviewPanel'
import {
  UserActionsController,
  type UserActionsControllerHandle,
} from '@/features/users/components/UserActionsController'
import { UserCoinTab } from '@/features/users/components/UserCoinTab'
import { UserDetailHeader } from '@/features/users/components/UserDetailHeader'
import { UserKpiRow } from '@/features/users/components/UserKpiRow'
import { UserSummaryTab } from '@/features/users/components/UserSummaryTab'
import {
  deriveBankStatus,
  deriveWalletStatus,
  processingReasonsFromUserStatus,
} from '@/features/users/lib/userDisplay'
import { usersApi } from '@/shared/api/users'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: '요약' },
  { id: 'coin', label: 'Coin' },
  { id: 'orders', label: '주문·거래' },
  { id: 'accountReview', label: '계좌·심사' },
  { id: 'disputes', label: '분쟁' },
  { id: 'security', label: '세션·보안' },
  { id: 'partners', label: '업체 연결' },
  { id: 'audit', label: '변경 이력' },
] as const

type TabId = (typeof TABS)[number]['id']

export function UserDetailPage() {
  const { userId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const queryClient = useQueryClient()
  const actionsRef = useRef<UserActionsControllerHandle>(null)
  const [creditOpen, setCreditOpen] = useState(false)

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => usersApi.getDetail(userId),
    enabled: Boolean(userId),
  })
  const { data: opsSnapshot } = useQuery({
    queryKey: ['user', userId, 'opsSnapshot'],
    queryFn: () => usersApi.getOpsSnapshot(userId),
    enabled: Boolean(userId),
  })

  function setTab(id: TabId) {
    setSearchParams({ tab: id })
  }

  async function refreshUser() {
    await queryClient.invalidateQueries({ queryKey: ['user', userId] })
    await queryClient.invalidateQueries({ queryKey: ['users'] })
    await queryClient.invalidateQueries({
      queryKey: ['user', userId, 'opsSnapshot'],
    })
    await queryClient.invalidateQueries({
      queryKey: ['user', userId, 'coins'],
    })
  }

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중…
      </p>
    )
  }

  if (!user) {
    return (
      <div className="p-[var(--space-page)]">
        <EmptyState
          title="사용자를 찾을 수 없습니다"
          actionLabel="목록으로"
          onAction={() => navigate('/users')}
        />
      </div>
    )
  }

  const bankStatus = opsSnapshot?.bankStatus ?? deriveBankStatus(user.status)
  const walletStatus =
    opsSnapshot?.walletStatus ?? deriveWalletStatus(user.status)
  const provisional = Boolean(opsSnapshot?.provisional)
  const processingReasons = processingReasonsFromUserStatus(user.status, {
    disputes: provisional ? undefined : opsSnapshot?.ongoingDisputes,
    walletStatus,
    bankStatus,
  })

  const tabItems = TABS.map((item) => {
    if (item.id === 'orders') {
      return { ...item, count: opsSnapshot?.lifetimeTrades }
    }
    if (item.id === 'disputes') {
      return { ...item, count: opsSnapshot?.ongoingDisputes }
    }
    if (item.id === 'security') {
      return { ...item, count: opsSnapshot?.activeSessions }
    }
    return { ...item }
  })

  return (
    <div className="p-[var(--space-page)]">
      <BackLink to="/users">← 사용자 목록</BackLink>
      <UserDetailHeader
        user={user}
        onSuspend={() => actionsRef.current?.openSuspend()}
        onUnsuspend={() => actionsRef.current?.openUnsuspend()}
        onOpenSessions={() => actionsRef.current?.openSessions()}
        onOpenWithdraw={() => actionsRef.current?.openWithdraw()}
        onGoAccountReview={() => setTab('accountReview')}
        onOpenCreditCoin={() => {
          setTab('coin')
          if (user.status === 'ACTIVE') setCreditOpen(true)
        }}
      />

      {provisional ? (
        <DataNotice>
          Coin·거래·세션 수치는{' '}
          <SampleBadge className="align-middle">샘플</SampleBadge> 입니다. 운영
          API가 준비되면 실제 값으로 대체됩니다.
        </DataNotice>
      ) : null}

      {processingReasons.length > 0 ? (
        <OutcomeNotice
          className="mb-5"
          title={`처리 필요 ${processingReasons.length}건`}
          items={processingReasons}
          tone="warning"
        />
      ) : null}

      <UserKpiRow
        opsSnapshot={opsSnapshot}
        bankStatus={bankStatus}
        onNavigateTab={setTab}
      />

      <Tabs
        className="mb-5"
        items={tabItems}
        value={tab}
        onChange={(id) => setTab(id as TabId)}
      />

      {tab === 'summary' ? (
        <UserSummaryTab
          user={user}
          bankStatus={bankStatus}
          walletStatus={walletStatus}
          opsSnapshot={opsSnapshot}
          provisional={provisional}
          onGoAccountReview={() => setTab('accountReview')}
          onGoAudit={() => setTab('audit')}
        />
      ) : tab === 'coin' ? (
        <UserCoinTab
          userId={user.id}
          userName={user.name}
          userStatus={user.status}
          creditOpen={creditOpen}
          onCreditOpenChange={setCreditOpen}
          onCredited={refreshUser}
        />
      ) : tab === 'accountReview' ? (
        <AccountReviewPanel
          user={user}
          bankStatus={bankStatus}
          bankName={opsSnapshot?.bankName}
          accountNumberMasked={opsSnapshot?.accountNumberMasked}
        />
      ) : (
        <div className="rounded-ds border border-border bg-surface px-4 py-8">
          <EmptyState
            title={`${TABS.find((t) => t.id === tab)?.label ?? ''} 연동 예정`}
            description="정보량이 많은 업무는 전용 상세 페이지로 확장하며, 현재는 탭 골격과 진입 흐름만 제공합니다."
          />
        </div>
      )}

      <UserActionsController
        ref={actionsRef}
        user={user}
        opsSnapshot={opsSnapshot}
        onChanged={refreshUser}
      />
    </div>
  )
}
