import {
  ActionMenu,
  Badge,
  Button,
  DefinitionList,
  OutcomeNotice,
  PanelLoadState,
  PanelSection,
  SidePanel,
  type ActionMenuItem,
  type OutcomeNoticeItem,
} from '@/design-system'
import { EditPartnerCreditLimitDrawer } from '@/features/partners/drawers/EditPartnerCreditLimitDrawer'
import { EditPartnerDrawer } from '@/features/partners/drawers/EditPartnerDrawer'
import { PartnerStatusDrawer } from '@/features/partners/drawers/PartnerStatusDrawers'
import {
  formatFeeRateBps,
  partnerStatusLabel,
  partnerStatusTone,
} from '@/features/partners/lib/partnersCopy'
import { partnersApi } from '@/shared/api/partners'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { Partner } from '@/shared/types/partner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

type Drawer = 'edit' | 'limit' | 'suspend' | 'resume' | 'terminate' | null

/**
 * 업체 목록 옆 패널 — 오늘 운영 요약 + 잔액·한도 + 연락처.
 * 정보 수정·한도 변경·중지/재개/종료는 360과 같은 Drawer를 연다.
 * 연동 키·수수료 정책·담당자·전환 내역은 탭이 필요해서 ↗ 360.
 */
export function PartnerSidePanel({
  partnerId,
  row,
  onClose,
}: {
  partnerId: string
  row?: Partner
  onClose: () => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [drawer, setDrawer] = useState<Drawer>(null)

  const partnerQuery = useQuery({
    queryKey: ['partner', partnerId],
    queryFn: () => partnersApi.getDetail(partnerId),
  })
  const dashboardQuery = useQuery({
    queryKey: ['partner-dashboard', partnerId],
    queryFn: () => partnersApi.getDashboard(partnerId),
  })
  const walletQuery = useQuery({
    queryKey: ['partner-wallet', partnerId],
    queryFn: () => partnersApi.getWallet(partnerId),
  })

  const partner = partnerQuery.data ?? row
  const dashboard = dashboardQuery.data
  const wallet = walletQuery.data
  const detailPath = `/partners/${partnerId}`

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['partner', partnerId] }),
      queryClient.invalidateQueries({ queryKey: ['partner-dashboard', partnerId] }),
      queryClient.invalidateQueries({ queryKey: ['partners'] }),
    ])
  }

  const frame = {
    label: '업체',
    eyebrow: partner ? `업체 · ${partner.code}` : '업체',
    title: partner?.name ?? '불러오는 중이에요…',
    meta: partner ? (
      <Badge tone={partnerStatusTone[partner.status]}>
        {partnerStatusLabel(partner.status)}
      </Badge>
    ) : null,
    onClose,
    expandTo: detailPath,
  }

  if (!partner) {
    return (
      <SidePanel {...frame}>
        <PanelLoadState
          error={partnerQuery.isError ? partnerQuery.error : null}
          errorTitle="업체를 불러오지 못했어요"
          onRetry={() => void partnerQuery.refetch()}
        />
      </SidePanel>
    )
  }

  const terminated = partner.status === 'TERMINATED'
  const setupIssues: OutcomeNoticeItem[] = []
  if (dashboard && !dashboard.setup.assetReady) {
    setupIssues.push('활성 업체 자산이 없어서 충전(CHARGE)이 안 돼요.')
  }
  if (dashboard && !dashboard.setup.feePolicyReady) {
    setupIssues.push({
      id: 'fee',
      label: '적용할 수수료 정책이 없어요. 수수료 탭에서 등록해 주세요.',
      onClick: () => navigate(`${detailPath}?tab=fees`),
    })
  }

  const menu: ActionMenuItem[] = [
    { id: 'edit', label: '정보 수정', onSelect: () => setDrawer('edit') },
    { id: 'limit', label: '마이너스 한도 변경', onSelect: () => setDrawer('limit') },
    ...(partner.status === 'ACTIVE'
      ? [{ id: 'suspend', label: '중지', onSelect: () => setDrawer('suspend') }]
      : []),
    ...(!terminated
      ? [
          {
            id: 'terminate',
            label: '종료',
            tone: 'danger' as const,
            onSelect: () => setDrawer('terminate'),
          },
        ]
      : []),
  ]

  const coin = (value: string | undefined) =>
    value === undefined ? '…' : `${formatCoinAmount(value)} MS`

  return (
    <>
      <SidePanel
        {...frame}
        footer={
          terminated ? null : (
            <>
              <ActionMenu items={menu} side="top">
                <Button variant="weak" size="lg">
                  관리 작업 ▾
                </Button>
              </ActionMenu>
              {partner.status === 'SUSPENDED' ? (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => setDrawer('resume')}
                >
                  재개
                </Button>
              ) : null}
            </>
          )
        }
        footerHint={terminated ? <span>종료된 업체는 조회만 할 수 있어요.</span> : null}
      >
        <div className="flex flex-col gap-5">
          {setupIssues.length > 0 ? (
            <OutcomeNotice tone="warning" title="연동 준비가 덜 됐어요" items={setupIssues} />
          ) : null}

          <PanelSection title="오늘">
            <DefinitionList
              dense
              columns={2}
              items={[
                {
                  label: '충전',
                  value: dashboard
                    ? `${dashboard.todayChargeCount}건 · ${coin(dashboard.todayChargeAmount)}`
                    : '…',
                },
                {
                  label: '환전',
                  value: dashboard
                    ? `${dashboard.todayRedeemCount}건 · ${coin(dashboard.todayRedeemAmount)}`
                    : '…',
                },
                { label: '수수료', value: coin(dashboard?.todayFeeAmount) },
                {
                  label: '현재 요율',
                  value: dashboard ? formatFeeRateBps(dashboard.activeFeeRateBps) : '…',
                },
                { label: '미정산 수수료', value: coin(dashboard?.accruedFeeAmount) },
              ]}
            />
          </PanelSection>

          <PanelSection title="잔액·마이너스 한도">
            {walletQuery.isError ? (
              <p className="text-sm text-danger">잔액을 불러오지 못했어요.</p>
            ) : (
              <DefinitionList
                dense
                items={[
                  { label: '업체 잔액', value: coin(wallet?.availableBalance) },
                  { label: '잠금', value: coin(wallet?.lockedBalance) },
                  {
                    label: '마이너스 한도',
                    value:
                      wallet?.creditLimit === '0'
                        ? '0 MS (음수 잔액 불가)'
                        : coin(wallet?.creditLimit),
                  },
                  { label: '남은 환전 가능액', value: coin(wallet?.remainingCredit) },
                ]}
              />
            )}
          </PanelSection>

          <PanelSection title="담당자 연락처">
            <DefinitionList
              dense
              items={[
                { label: '이름', value: partner.contactName },
                { label: '전화', value: partner.contactPhone },
                { label: '이메일', value: partner.contactEmail },
                { label: '텔레그램', value: partner.contactTelegram ?? '—' },
              ]}
            />
          </PanelSection>

          <PanelSection title="기타">
            <DefinitionList
              dense
              items={[
                { label: '메모', value: partner.memo ?? '—' },
                { label: '등록', value: formatDateTime(partner.createdAt) },
                { label: '수정', value: formatDateTime(partner.updatedAt) },
              ]}
            />
          </PanelSection>
        </div>
      </SidePanel>

      <EditPartnerDrawer
        open={drawer === 'edit'}
        partner={partner}
        onClose={() => setDrawer(null)}
      />
      <EditPartnerCreditLimitDrawer
        open={drawer === 'limit'}
        partnerId={partner.id}
        wallet={wallet}
        onClose={() => setDrawer(null)}
      />
      {drawer === 'suspend' || drawer === 'resume' || drawer === 'terminate' ? (
        <PartnerStatusDrawer
          open
          action={drawer}
          partner={partner}
          onClose={() => setDrawer(null)}
          onDone={refresh}
        />
      ) : null}
    </>
  )
}
