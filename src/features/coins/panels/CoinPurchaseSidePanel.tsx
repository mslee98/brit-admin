import {
  Amount,
  Badge,
  Button,
  DefinitionList,
  LinkCell,
  OutcomeNotice,
  PanelSection,
  SidePanel,
} from '@/design-system'
import {
  COIN_PURCHASE_STATUS_LABEL,
  COIN_PURCHASE_STATUS_TONE,
} from '@/features/coins/lib/purchaseDisplay'
import { useUserWallet } from '@/features/users/lib/useUserWallet'
import { workbenchPath } from '@/features/workbench/workbenchTypes'
import { coinsApi } from '@/shared/api/coins'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinPurchase } from '@/shared/types/coin'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

const RECENT_SIZE = 20

/**
 * 충전 목록 옆 패널 — 조회 전용.
 * 입금 확인·지급 확정은 입금 대조·중복 경고가 있는 워크벤치 한 곳에서만 한다.
 * 단건 조회 API가 없어 목록 행을 그대로 쓴다.
 */
export function CoinPurchaseSidePanel({
  purchase,
  onClose,
}: {
  purchase: CoinPurchase | undefined
  onClose: () => void
}) {
  const navigate = useNavigate()
  const userId = purchase?.userId ?? ''
  const walletQuery = useUserWallet(userId, Boolean(userId))
  const historyQuery = useQuery({
    queryKey: ['coin-purchases', 'by-user', userId],
    queryFn: () => coinsApi.listPurchases({ userId, page: 1, size: RECENT_SIZE }),
    enabled: Boolean(userId),
  })

  if (!purchase) {
    return (
      <SidePanel label="충전" eyebrow="충전" title="충전 요청" onClose={onClose}>
        <p className="text-sm text-text-secondary">
          이 페이지에 없는 충전 요청이에요. 목록에서 다시 골라 주세요.
        </p>
      </SidePanel>
    )
  }

  const pending = purchase.status === 'PENDING'
  const otherPending = (historyQuery.data?.items ?? []).filter(
    (row) => row.id !== purchase.id && row.status === 'PENDING',
  ).length
  const wallet = walletQuery.data
  const userLabel = purchase.name || purchase.loginId || '사용자'

  return (
    <SidePanel
      label="충전"
      eyebrow={`충전 · ${purchase.loginId}`}
      title={userLabel}
      meta={
        <Badge tone={COIN_PURCHASE_STATUS_TONE[purchase.status]}>
          {COIN_PURCHASE_STATUS_LABEL[purchase.status]}
        </Badge>
      }
      onClose={onClose}
      expandTo={`/users/${purchase.userId}?tab=coin`}
      footer={
        pending ? (
          <Button
            size="lg"
            onClick={() =>
              navigate(workbenchPath('purchase', purchase.id, { userId: purchase.userId }))
            }
          >
            워크벤치에서 처리
          </Button>
        ) : null
      }
      footerHint={
        pending ? (
          <span>입금 확인·지급은 워크벤치에서 해요.</span>
        ) : (
          <span>끝난 요청이라 조회만 할 수 있어요.</span>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <Amount value={purchase.amount} unit="Coin" size="display" />

        {pending && otherPending > 0 ? (
          <OutcomeNotice
            tone="warning"
            title="중복 확인"
            items={[`이 회원에게 대기 중인 충전이 ${otherPending}건 더 있어요.`]}
          />
        ) : null}

        <PanelSection title="요청">
          <DefinitionList
            dense
            items={[
              { label: '요청 시각', value: formatDateTime(purchase.createdAt) },
              { label: '완료 시각', value: formatDateTime(purchase.completedAt) },
            ]}
          />
        </PanelSection>

        <PanelSection title="회원 지갑">
          {wallet ? (
            <DefinitionList
              dense
              items={[
                { label: '합계', value: `${formatCoinAmount(wallet.totalBalance)} Coin` },
                {
                  label: '판매 가능',
                  value: `${formatCoinAmount(wallet.sellableBalance)} Coin`,
                },
                {
                  label: '판매 불가',
                  value: `${formatCoinAmount(wallet.nonSellableBalance)} Coin`,
                },
              ]}
            />
          ) : walletQuery.isError ? (
            <p className="text-sm text-danger">지갑을 불러오지 못했어요.</p>
          ) : (
            <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
          )}
          <div className="mt-2">
            <LinkCell to={`/users/${purchase.userId}`}>회원 정보 보기</LinkCell>
          </div>
        </PanelSection>
      </div>
    </SidePanel>
  )
}
