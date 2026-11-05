import {
  AdminActionDrawer,
  Badge,
  Button,
  DefinitionList,
} from '@/design-system'
import {
  coinLotStatusLabel,
  coinLotStatusTone,
  coinSourceTypeLabel,
} from '@/features/users/lib/coinCopy'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinLotItem } from '@/shared/types/coin'

type Props = {
  lot: CoinLotItem | null
  onClose: () => void
}

export function CoinLotDetailDrawer({ lot, onClose }: Props) {
  return (
    <AdminActionDrawer
      open={Boolean(lot)}
      title="들어온 Coin 상세"
      description={
        lot
          ? `${coinSourceTypeLabel(lot.sourceType)} · ${formatDateTime(lot.createdAt)}`
          : undefined
      }
      size="md"
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <Button size="sm" variant="secondary" onClick={onClose}>
            닫기
          </Button>
        </div>
      }
    >
      {lot ? (
        <DefinitionList
          dense
          items={[
            {
              label: '출처',
              value: (
                <span className="inline-flex flex-wrap items-center gap-2">
                  {coinSourceTypeLabel(lot.sourceType)}
                  <Badge tone={lot.sellable ? 'brand' : 'neutral'}>
                    {lot.sellable ? '판매 가능' : '판매 불가'}
                  </Badge>
                </span>
              ),
            },
            {
              label: '상태',
              value: (
                <Badge tone={coinLotStatusTone(lot.status)}>
                  {coinLotStatusLabel(lot.status)}
                </Badge>
              ),
            },
            {
              label: '최초 지급',
              value: formatCoinAmount(lot.originalAmount),
            },
            {
              label: '사용·소진',
              value: formatCoinAmount(lot.consumedAmount),
            },
            {
              label: '잔여',
              value: formatCoinAmount(lot.remainingAmount),
            },
            {
              label: '잠금',
              value: formatCoinAmount(lot.lockedAmount),
            },
            {
              label: '사용 가능 시각',
              value: formatDateTime(lot.availableAt),
            },
            {
              label: '생성',
              value: formatDateTime(lot.createdAt),
            },
            {
              label: '기록 ID',
              value: (
                <span className="font-mono text-caption text-text-secondary">
                  {lot.id}
                </span>
              ),
            },
          ]}
        />
      ) : null}
    </AdminActionDrawer>
  )
}
