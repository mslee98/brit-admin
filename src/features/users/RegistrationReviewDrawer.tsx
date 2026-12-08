import { AdminActionDrawer } from '@/design-system'
import { RegistrationReview } from '@/features/users/registration/RegistrationReview'

type Props = {
  userId: string | null
  open: boolean
  onClose: () => void
  onCompleted?: () => void
}

/**
 * 가입 심사를 모달 Drawer로 연다 — 목록 맥락이 없는 곳(워크벤치)용.
 * 가입 승인 목록은 `RegistrationReviewPanel`(비모달 사이드 패널)을 쓴다.
 */
export function RegistrationReviewDrawer({
  userId,
  open,
  onClose,
  onCompleted,
}: Props) {
  if (!userId) return null
  return (
    <RegistrationReview
      key={userId}
      userId={userId}
      onCompleted={() => {
        onCompleted?.()
        onClose()
      }}
    >
      {(frame) => (
        <>
          <AdminActionDrawer
            open={open}
            title={typeof frame.title === 'string' ? frame.title : '가입 심사'}
            size="md"
            onClose={frame.onBack ?? onClose}
            footer={
              frame.footer ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 text-sm text-text-tertiary">
                    {frame.onBack ? (
                      <button
                        type="button"
                        className="font-semibold text-text-secondary hover:text-text"
                        onClick={frame.onBack}
                      >
                        ← 뒤로
                      </button>
                    ) : (
                      frame.footerHint
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">{frame.footer}</div>
                </div>
              ) : undefined
            }
          >
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {frame.meta}
            </div>
            {frame.body}
          </AdminActionDrawer>
          {frame.dialogs}
        </>
      )}
    </RegistrationReview>
  )
}
