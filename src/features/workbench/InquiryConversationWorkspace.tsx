import { EmptyState } from '@/design-system'
import { InquiryInspector } from '@/features/inbox/InquiryInspector'
import { InquiryWorkbenchPane } from '@/features/inbox/InquiryWorkbenchPane'
import { WorkbenchLayout } from '@/features/workbench/WorkbenchLayout'
import { supportApi } from '@/shared/api/support'
import { getSessionUser } from '@/shared/auth/session'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'

type Props = {
  conversationId: string
  queue: ReactNode
}

/** Unified Queue + 일반 CS Conversation + Inspector */
export function InquiryConversationWorkspace({
  conversationId,
  queue,
}: Props) {
  const sessionUser = getSessionUser()
  const [sheetOpen, setSheetOpen] = useState(false)

  const { data: conversation } = useQuery({
    queryKey: ['support', conversationId],
    queryFn: () => supportApi.getDetail(conversationId),
  })

  useEffect(() => {
    setSheetOpen(false)
  }, [conversationId])

  return (
    <WorkbenchLayout
      queue={queue}
      main={
        <InquiryWorkbenchPane
          conversationId={conversationId}
          sessionUserId={sessionUser?.id ?? null}
        />
      }
      inspector={
        conversation ? (
          <InquiryInspector conversation={conversation} />
        ) : (
          <EmptyState
            title="상담을 불러오는 중"
            description="잠시만 기다려 주세요."
          />
        )
      }
      showInspector
      inspectorOpen={sheetOpen}
      onInspectorClose={() => setSheetOpen(false)}
      inspectorTitle="상담 정보"
    />
  )
}
