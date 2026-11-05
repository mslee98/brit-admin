import {
  AdminActionDrawer,
  Badge,
  Button,
  DefinitionList,
} from '@/design-system'
import {
  coinBalanceTypeLabel,
  coinLedgerTypeLabel,
  coinReferenceLabel,
  isCoinLockLedgerType,
} from '@/features/users/lib/coinCopy'
import { formatCoinAmount, formatDateTime } from '@/shared/lib/utils'
import type { CoinHistoryItem } from '@/shared/types/coin'

type Props = {
  entry: CoinHistoryItem | null
  onClose: () => void
}

export function CoinLedgerDetailDrawer({ entry, onClose }: Props) {
  const lock = entry ? isCoinLockLedgerType(entry.type) : false
  const signed =
    entry == null
      ? ''
      : `${entry.direction === 'IN' ? '+' : '−'}${formatCoinAmount(entry.amount)}`

  return (
    <AdminActionDrawer
      open={Boolean(entry)}
      title="내역 상세"
      description={
        entry ? formatDateTime(entry.createdAt) : undefined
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
      {entry ? (
        <DefinitionList
          dense
          items={[
            {
              label: '유형',
              value: (
                <Badge
                  tone={
                    lock
                      ? 'warning'
                      : entry.direction === 'IN'
                        ? 'success'
                        : 'danger'
                  }
                >
                  {coinLedgerTypeLabel(entry.type)}
                </Badge>
              ),
            },
            {
              label: '변동',
              value: (
                <span
                  className={
                    lock
                      ? 'tabular-nums text-warning'
                      : entry.direction === 'IN'
                        ? 'tabular-nums text-success'
                        : 'tabular-nums text-danger'
                  }
                >
                  {signed}
                </span>
              ),
            },
            {
              label: '대상 잔액',
              value: coinBalanceTypeLabel(entry.balanceType),
            },
            {
              label: '참조',
              value: coinReferenceLabel(entry.reference),
            },
            {
              label: '참조 유형',
              value: entry.reference?.type ?? '—',
            },
            {
              label: '참조 ID',
              value: entry.reference?.id ? (
                <span className="font-mono text-caption text-text-secondary">
                  {entry.reference.id}
                </span>
              ) : (
                '—'
              ),
            },
            {
              label: '내역 ID',
              value: (
                <span className="font-mono text-caption text-text-secondary">
                  {entry.id}
                </span>
              ),
            },
            {
              label: '처리 일시',
              value: formatDateTime(entry.createdAt),
            },
          ]}
        />
      ) : null}
    </AdminActionDrawer>
  )
}
