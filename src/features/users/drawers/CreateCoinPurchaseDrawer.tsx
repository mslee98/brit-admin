import { AdminActionDrawer, Button } from '@/design-system'
import { CreateCoinPurchaseForm } from '@/features/users/actions/CreateCoinPurchaseForm'
import { useOpenInstance } from '@/shared/lib/actionFrame'

/** 충전 요청 Drawer — 내용은 `CreateCoinPurchaseForm` (사이드 패널과 공유) */
export function CreateCoinPurchaseDrawer({
  open,
  userId,
  userName,
  onClose,
}: {
  open: boolean
  userId: string
  userName: string
  onClose: () => void
}) {
  const instance = useOpenInstance(open)
  return (
    <CreateCoinPurchaseForm
      key={instance}
      userId={userId}
      userName={userName}
      onClose={onClose}
    >
      {(frame) => (
        <>
          <AdminActionDrawer
            open={open}
            title="충전 요청"
            description={`${userName}의 입금을 확인하기 전, 대기 충전을 만들어요.`}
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
    </CreateCoinPurchaseForm>
  )
}
