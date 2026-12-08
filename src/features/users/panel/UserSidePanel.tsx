import {
  Amount,
  BankAccountStatusBadge,
  Button,
  ConfirmDialog,
  DefinitionList,
  OutcomeNotice,
  PanelLoadState,
  PanelSection,
  SidePanel,
  UserStatusBadge,
  WalletStatusBadge,
  useToast,
} from '@/design-system'
import { CreateCoinPurchaseForm } from '@/features/users/actions/CreateCoinPurchaseForm'
import { CreditCoinForm } from '@/features/users/actions/CreditCoinForm'
import { SuspendUserForm } from '@/features/users/actions/SuspendUserForm'
import type { ActionFrame } from '@/shared/lib/actionFrame'
import {
  deriveBankStatus,
  deriveWalletStatus,
  processingItemsFromUserStatus,
} from '@/features/users/lib/userDisplay'
import { useUserWallet } from '@/features/users/lib/useUserWallet'
import { workbenchPath } from '@/features/workbench/workbenchTypes'
import { formatApiError } from '@/shared/api/types'
import { usersApi } from '@/shared/api/users'
import { formatAccountNumber, formatCoinAmount, formatDateTime, formatPhone, formatResidentNumber } from '@/shared/lib/utils'
import type { AdminUserListItem } from '@/shared/types/user'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

type Step = 'view' | 'suspend' | 'credit' | 'purchase'

const STEP_TITLE: Record<Exclude<Step, 'view'>, string> = {
  suspend: '이용 정지',
  credit: 'Coin 보정',
  purchase: '충전 요청',
}

type Props = {
  userId: string
  /** 목록 행 — 상세를 받기 전 머리말을 바로 그린다 */
  row?: AdminUserListItem
  onClose: () => void
}

/**
 * 사용자 목록 옆 패널 (docs/list-side-panel-design.md §3 사용자).
 * 보기 → 작업 단계(정지·Coin 보정·충전 요청) → 확인 창 → 같은 사용자 보기로 복귀.
 * 탭이 필요한 조사(기기·감사 로그·내역 전체)는 ↗ 360 화면.
 */
export function UserSidePanel({ userId, row, onClose }: Props) {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [step, setStep] = useState<Step>('view')
  const [unsuspendOpen, setUnsuspendOpen] = useState(false)
  const [unsuspendError, setUnsuspendError] = useState('')

  const detailQuery = useQuery({
    queryKey: ['user', userId],
    queryFn: () => usersApi.getDetail(userId),
  })
  const snapshotQuery = useQuery({
    queryKey: ['user', userId, 'opsSnapshot'],
    queryFn: () => usersApi.getOpsSnapshot(userId),
  })
  const walletQuery = useUserWallet(userId)

  const unsuspend = useMutation({
    mutationFn: () => usersApi.unsuspend(userId),
  })

  const user = detailQuery.data ?? row
  const snapshot = snapshotQuery.data
  const wallet = walletQuery.data
  const provisional = Boolean(snapshot?.provisional)

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['user', userId] }),
      queryClient.invalidateQueries({ queryKey: ['users'] }),
      queryClient.invalidateQueries({ queryKey: ['ops-summary'] }),
    ])
  }

  const backToView = () => setStep('view')

  if (!user) {
    return (
      <SidePanel label="사용자" eyebrow="사용자" title="불러오는 중이에요…" onClose={onClose}>
        <PanelLoadState
          error={detailQuery.isError ? detailQuery.error : null}
          errorTitle="사용자를 불러오지 못했어요"
          onRetry={() => void detailQuery.refetch()}
        />
      </SidePanel>
    )
  }

  const status = user.status
  const bankStatus = snapshot?.bankStatus ?? user.bankStatus ?? deriveBankStatus(status)
  const walletStatus = snapshot?.walletStatus ?? user.walletStatus ?? deriveWalletStatus(status)
  const active = status === 'ACTIVE'

  const frameProps = {
    label: '사용자',
    title: user.name,
    meta: <UserStatusBadge status={status} />,
    onClose,
    expandTo: `/users/${userId}`,
  }

  /** 작업 단계 — 폼 조각을 패널에 끼운다. 성공·취소 모두 보기로 돌아온다 */
  function renderStep(frame: ActionFrame, title: string) {
    return (
      <>
        <SidePanel
          {...frameProps}
          onBack={frame.requestClose}
          onClose={() => {
            // 결과를 모르는 지급 등은 requestClose가 다시 불러오게 한다
            frame.requestClose()
            onClose()
          }}
          footer={frame.footer}
          footerHint={frame.footerHint}
        >
          <h3 className="mb-4 text-section font-bold text-text">{title}</h3>
          {frame.body}
        </SidePanel>
        {frame.dialogs}
      </>
    )
  }

  if (step === 'suspend') {
    return (
      <SuspendUserForm
        userId={userId}
        userName={user.name}
        opsSnapshot={snapshot}
        onChanged={refresh}
        onClose={backToView}
        buttonSize="lg"
      >
        {(frame) => renderStep(frame, STEP_TITLE.suspend)}
      </SuspendUserForm>
    )
  }
  if (step === 'credit') {
    return (
      <CreditCoinForm
        userId={userId}
        userName={user.name}
        wallet={wallet}
        onCredited={refresh}
        onClose={backToView}
        buttonSize="lg"
      >
        {(frame) => renderStep(frame, STEP_TITLE.credit)}
      </CreditCoinForm>
    )
  }
  if (step === 'purchase') {
    return (
      <CreateCoinPurchaseForm
        userId={userId}
        userName={user.name}
        onClose={backToView}
        buttonSize="lg"
      >
        {(frame) => renderStep(frame, STEP_TITLE.purchase)}
      </CreateCoinPurchaseForm>
    )
  }

  // ── 보기 ──
  const pendingBank = snapshot?.pendingBankAccount ?? null
  const processing = processingItemsFromUserStatus(status, {
    disputes: provisional ? undefined : snapshot?.ongoingDisputes,
    walletStatus,
    bankStatus,
    pendingBankAccountChange: Boolean(pendingBank) || user.pendingBankAccountChange,
  }).map((item) => ({
    id: item.id,
    label: item.label,
    onClick: () => {
      if (item.id === 'join-pending') {
        navigate(`/users/approvals?review=${userId}`)
      } else if (item.id === 'bank-pending' && pendingBank) {
        navigate(workbenchPath('bank', pendingBank.id, { userId }))
      } else if (item.action.kind === 'tab') {
        navigate(`/users/${userId}?tab=${item.action.tab}`)
      } else if (item.action.action === 'unsuspend') {
        setUnsuspendError('')
        setUnsuspendOpen(true)
      }
    },
  }))

  let footer: ReactNode = null
  let footerHint: ReactNode = null
  if (active) {
    footer = (
      <>
        <Button variant="dangerWeak" size="lg" onClick={() => setStep('suspend')}>
          이용 정지
        </Button>
        <Button variant="secondary" size="lg" onClick={() => setStep('purchase')}>
          충전 요청
        </Button>
        <Button variant="weak" size="lg" onClick={() => setStep('credit')}>
          Coin 보정
        </Button>
      </>
    )
  } else if (status === 'SUSPENDED') {
    footer = (
      <Button
        size="lg"
        onClick={() => {
          setUnsuspendError('')
          setUnsuspendOpen(true)
        }}
      >
        정지 해제
      </Button>
    )
  } else if (status === 'PENDING') {
    footer = (
      <Button variant="weak" size="lg" onClick={() => navigate(`/users/approvals?review=${userId}`)}>
        가입 심사 열기
      </Button>
    )
  } else {
    footerHint = <span>조회만 할 수 있어요.</span>
  }

  const detail = detailQuery.data

  return (
    <>
      <SidePanel
        {...frameProps}
        eyebrow={`사용자 · ${user.loginId}`}
        footer={footer}
        footerHint={footerHint}
      >
        <div className="flex flex-col gap-5">
          {processing.length > 0 ? (
            <OutcomeNotice tone="warning" title={`처리 필요 ${processing.length}건`} items={processing} />
          ) : null}

          <PanelSection title="Coin">
            {wallet ? (
              <>
                <Amount value={wallet.totalBalance} unit="Coin" size="section" />
                <DefinitionList
                  dense
                  items={[
                    { label: '판매 가능', value: `${formatCoinAmount(wallet.sellableBalance)} Coin` },
                    { label: '판매 불가', value: `${formatCoinAmount(wallet.nonSellableBalance)} Coin` },
                    { label: '잠금', value: `${formatCoinAmount(wallet.lockedBalance)} Coin` },
                    { label: '지갑', value: <WalletStatusBadge status={walletStatus} /> },
                  ]}
                />
              </>
            ) : walletQuery.isError ? (
              <p className="text-sm text-danger">지갑을 불러오지 못했어요.</p>
            ) : (
              <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
            )}
          </PanelSection>

          <PanelSection title="출금 계좌">
            <DefinitionList
              dense
              items={[
                // 은행과 계좌번호를 한 줄에 붙이면 좁은 패널에서 번호가 끊겨 따로 둔다
                { label: '은행', value: snapshot?.bankName ?? '—' },
                { label: '계좌번호', value: formatAccountNumber(snapshot) },
                { label: '상태', value: <BankAccountStatusBadge status={bankStatus} /> },
                ...(pendingBank
                  ? [
                      {
                        label: '변경 신청 은행',
                        value: pendingBank.bankName ?? pendingBank.bankCode,
                      },
                      { label: '변경 신청 계좌', value: formatAccountNumber(pendingBank) },
                    ]
                  : []),
              ]}
            />
          </PanelSection>

          <PanelSection title="활동" sample={provisional}>
            <DefinitionList
              dense
              items={[
                { label: '진행 거래', value: snapshot ? `${snapshot.ongoingTrades}건` : '—' },
                { label: '진행 분쟁', value: snapshot ? `${snapshot.ongoingDisputes}건` : '—' },
                { label: '누적 거래', value: snapshot ? `${snapshot.lifetimeTrades}건` : '—' },
              ]}
            />
          </PanelSection>

          <PanelSection title="회원">
            <DefinitionList
              dense
              items={[
                { label: '닉네임', value: user.nickname ?? '—' },
                { label: '휴대전화', value: formatPhone(user.phoneE164) },
                ...(detail
                  ? [{ label: '주민번호', value: formatResidentNumber(detail) }]
                  : []),
                { label: '가입 신청', value: formatDateTime(user.registrationSubmittedAt) },
                { label: '최근 로그인', value: formatDateTime(user.lastLoginAt) },
                ...(status === 'SUSPENDED' && detail
                  ? [
                      { label: '정지 시각', value: formatDateTime(detail.suspendedAt) },
                      { label: '정지 사유', value: detail.suspensionReason ?? '—' },
                    ]
                  : []),
              ]}
            />
          </PanelSection>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={unsuspendOpen}
        title="정지를 해제할까요?"
        description={`${user.name} · 사용자가 다시 로그인할 수 있어요.`}
        confirmLabel="해제"
        outcomes={['이용 정지 상태가 해제돼요.']}
        error={unsuspendError}
        onClose={() => setUnsuspendOpen(false)}
        onConfirm={async () => {
          setUnsuspendError('')
          try {
            await unsuspend.mutateAsync()
          } catch (e) {
            setUnsuspendError(formatApiError(e))
            throw e
          }
          await refresh()
          toast.success('정지를 해제했어요.')
        }}
      />
    </>
  )
}
