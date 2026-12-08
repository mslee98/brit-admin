import { SidePanel } from '@/design-system'
import { RegistrationReview } from '@/features/users/registration/RegistrationReview'

type Props = {
  userId: string
  onClose: () => void
  /** 승인·반려 후 — 가입 승인 목록은 다음 건을 연다 */
  onCompleted: () => void
}

/** 가입 승인 목록 옆 비모달 심사 패널 */
export function RegistrationReviewPanel({ userId, onClose, onCompleted }: Props) {
  return (
    <RegistrationReview key={userId} userId={userId} onCompleted={onCompleted}>
      {(frame) => (
        <>
          <SidePanel
            label="가입 심사"
            eyebrow="가입 승인"
            title={frame.title}
            meta={frame.meta}
            onBack={frame.onBack}
            onClose={onClose}
            expandTo={`/users/${userId}`}
            footer={frame.footer}
            footerHint={frame.footerHint}
          >
            {frame.body}
          </SidePanel>
          {frame.dialogs}
        </>
      )}
    </RegistrationReview>
  )
}
