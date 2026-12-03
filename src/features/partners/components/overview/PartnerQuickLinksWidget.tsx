import { Button, WidgetCard } from '@/design-system'
import { partnerLabels } from '@/features/partners/lib/partnersCopy'
import { ArrowLeftRight, KeyRound, Percent, Users } from 'lucide-react'

type TabId = 'members' | 'clients' | 'exchanges' | 'fees'

type Props = {
  onGoTab: (tab: TabId) => void
}

/** 탭 바로가기만 — 중지/종료 등 위험 조치는 헤더 관리 작업으로 통일 */
export function PartnerQuickLinksWidget({ onGoTab }: Props) {
  return (
    <WidgetCard
      title="바로가기"
      description="담당자·연동 키·전환·수수료 탭으로 이동해요."
      fill
    >
      <div className="flex flex-col gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start gap-2"
          onClick={() => onGoTab('members')}
        >
          <Users size={16} strokeWidth={1.75} />
          {partnerLabels.tabMembers}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start gap-2"
          onClick={() => onGoTab('clients')}
        >
          <KeyRound size={16} strokeWidth={1.75} />
          {partnerLabels.tabClients}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start gap-2"
          onClick={() => onGoTab('exchanges')}
        >
          <ArrowLeftRight size={16} strokeWidth={1.75} />
          {partnerLabels.tabExchanges}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-start gap-2"
          onClick={() => onGoTab('fees')}
        >
          <Percent size={16} strokeWidth={1.75} />
          {partnerLabels.tabFees}
        </Button>
      </div>
    </WidgetCard>
  )
}
