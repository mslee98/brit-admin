import { DefinitionList, WidgetCard } from '@/design-system'
import { formatCoinAmount } from '@/shared/lib/utils'
import type { PartnerWallet } from '@/shared/types/partner'

type Props = {
  wallet?: PartnerWallet
  loading?: boolean
  onEditLimit: () => void
}

export function PartnerWalletWidget({ wallet, loading, onEditLimit }: Props) {
  const show = (value: string | undefined) =>
    loading ? '…' : `${formatCoinAmount(value ?? '0')} MS`

  return (
    <WidgetCard
      title="업체 잔액 · 마이너스 한도"
      action={
        <button
          type="button"
          onClick={onEditLimit}
          className="text-sm font-medium text-brand hover:underline"
        >
          한도 변경
        </button>
      }
    >
      <DefinitionList
        dense
        items={[
          { label: '업체 잔액', value: show(wallet?.availableBalance) },
          {
            label: '마이너스 한도',
            value:
              !loading && wallet?.creditLimit === '0'
                ? '0 MS (음수 잔액 불가)'
                : show(wallet?.creditLimit),
          },
          { label: '남은 환전 가능액', value: show(wallet?.remainingCredit) },
        ]}
      />
    </WidgetCard>
  )
}
