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
import { UserAuditTab } from '@/features/users/components/UserAuditTab'
import { UserCoinTab } from '@/features/users/components/UserCoinTab'
import { UserDetailHeader } from '@/features/users/components/UserDetailHeader'
import { UserDisputesTab } from '@/features/users/components/UserDisputesTab'
import { UserKpiRow } from '@/features/users/components/UserKpiRow'
import { UserOrdersTab } from '@/features/users/components/UserOrdersTab'
import { UserPartnersTab } from '@/features/users/components/UserPartnersTab'
import { UserSecurityTab } from '@/features/users/components/UserSecurityTab'
import { UserSummaryTab } from '@/features/users/components/UserSummaryTab'
import {
  deriveBankStatus,
  deriveWalletStatus,
  processingItemsFromUserStatus,
} from '@/features/users/lib/userDisplay'
import { safeReturnPath } from '@/features/workbench/returnPath'
import { usersApi } from '@/shared/api/users'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

const TABS = [
  { id: 'summary', label: '개요' },
  { id: 'coin', label: 'Coin·내역' },
  { id: 'orders', label: '주문·거래' },
  { id: 'accountReview', label: '계좌·심사' },
  { id: 'disputes', label: '분쟁' },
  { id: 'security', label: '로그인 기기·보안' },
  { id: 'partners', label: '업체 연결' },
  { id: 'audit', label: '변경 이력' },
] as const

type TabId = (typeof TABS)[number]['id']

export function UserDetailPage() {
  const { userId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as TabId) || 'summary'
  const returnTo = safeReturnPath(searchParams.get('return'))
  const queryClient = useQueryClient()
  const actionsRef = useRef<UserActionsControllerHandle>(null)
  const [creditOpen, setCreditOpen] = useState(false)
  const [purchaseOpen, setPurchaseOpen] = useState(false)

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
    await queryClient.invalidateQueries({ queryKey: ['bank-account-reviews'] })
    await queryClient.invalidateQueries({ queryKey: ['ops-summary'] })
  }

  if (isLoading) {
    return (
      <p className="p-[var(--space-page)] text-sm text-text-secondary">
        불러오는 중이에요…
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
  const processingItems = processingItemsFromUserStatus(user.status, {
    disputes: provisional ? undefined : opsSnapshot?.ongoingDisputes,
    walletStatus,
    bankStatus,
    pendingBankAccountChange: Boolean(opsSnapshot?.pendingBankAccount),
    awaitingBankResubmission: user.registrationBankRejection != null,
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
      <BackLink to={returnTo ?? '/users'}>
        {returnTo ? '← 워크벤치로 돌아가기' : '← 사용자 목록'}
      </BackLink>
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
        onOpenCoinPurchase={() => {
          setTab('coin')
          if (user.status === 'ACTIVE') setPurchaseOpen(true)
        }}
      />

      {provisional ? (
        <DataNotice>
          Coin·거래·로그인 기기 수치는{' '}
          <SampleBadge className="align-middle">샘플</SampleBadge>이에요. 운영
          API가 준비되면 실제 값으로 대체돼요.
        </DataNotice>
      ) : null}

      {processingItems.length > 0 ? (
        <OutcomeNotice
          className="mb-5"
          title={`처리 필요 ${processingItems.length}건`}
          items={processingItems.map((item) => ({
            id: item.id,
            label: item.label,
            onClick: () => {
              if (item.action.kind === 'tab') {
                setTab(item.action.tab)
                return
              }
              if (item.action.action === 'unsuspend') {
                actionsRef.current?.openUnsuspend()
              }
            },
          }))}
          tone="warning"
        />
      ) : null}

      <UserKpiRow opsSnapshot={opsSnapshot} onNavigateTab={setTab} />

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
          walletStatus={walletStatus}
          creditOpen={creditOpen}
          onCreditOpenChange={setCreditOpen}
          purchaseOpen={purchaseOpen}
          onPurchaseOpenChange={setPurchaseOpen}
          onCredited={refreshUser}
        />
      ) : tab === 'orders' ? (
        <UserOrdersTab userId={user.id} opsSnapshot={opsSnapshot} />
      ) : tab === 'accountReview' ? (
        <AccountReviewPanel user={user} opsSnapshot={opsSnapshot} />
      ) : tab === 'disputes' ? (
        <UserDisputesTab userId={user.id} opsSnapshot={opsSnapshot} />
      ) : tab === 'security' ? (
        <UserSecurityTab
          user={user}
          opsSnapshot={opsSnapshot}
          onTerminateSessions={() => actionsRef.current?.openSessions()}
          onSuspend={() => actionsRef.current?.openSuspend()}
          onUnsuspend={() => actionsRef.current?.openUnsuspend()}
        />
      ) : tab === 'partners' ? (
        <UserPartnersTab userId={user.id} />
      ) : tab === 'audit' ? (
        <UserAuditTab user={user} opsSnapshot={opsSnapshot} />
      ) : (
        <EmptyState title="알 수 없는 탭" />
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
