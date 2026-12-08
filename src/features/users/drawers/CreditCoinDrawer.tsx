import { AdminActionDrawer, Button } from '@/design-system'
import { CreditCoinForm } from '@/features/users/actions/CreditCoinForm'
import { useOpenInstance } from '@/shared/lib/actionFrame'
import type { CoinWallet } from '@/shared/types/coin'

/** Coin 보정 Drawer — 내용·멱등 처리는 `CreditCoinForm` (사이드 패널과 공유) */
export function CreditCoinDrawer({
  open,
  userId,
  userName,
  wallet,
  onClose,
  onCredited,
}: {
  open: boolean
  userId: string
  userName: string
  wallet: CoinWallet | undefined
  onClose: () => void
  onCredited: () => Promise<void>
}) {
  const instance = useOpenInstance(open)
  return (
    <CreditCoinForm
      key={instance}
      userId={userId}
      userName={userName}
      wallet={wallet}
      onCredited={onCredited}
      onClose={onClose}
    >
      {(frame) => (
        <>
          <AdminActionDrawer
            open={open}
            title="Coin 보정"
            description={`${userName} 지갑을 보정해요. 현재는 지급만 가능하고, 차감 API는 연동 예정이에요.`}
            size="md"
            onClose={frame.requestClose}
            footer={
              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={frame.requestClose}>
                  취소
                </Button>
                {frame.footer}
              </div>
            }
          >
            {frame.body}
          </AdminActionDrawer>
          {frame.dialogs}
        </>
      )}
    </CreditCoinForm>
  )
}
