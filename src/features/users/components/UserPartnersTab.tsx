import {
  BentoCell,
  BentoGrid,
  DataNotice,
  EmptyState,
  WidgetCard,
} from '@/design-system'
import type { UserOpsSnapshot } from '@/shared/types/user'
import { Building2, RefreshCw } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

type Props = {
  opsSnapshot?: UserOpsSnapshot
}

/**
 * 업체 연결 — 포털 연동·충전/환전 맥락. 사용자↔업체 멤버십 API 전 UI 골격.
 */
export function UserPartnersTab({ opsSnapshot }: Props) {
  const navigate = useNavigate()
  const partnerActivities =
    opsSnapshot?.recentActivities.filter(
      (a) => a.type === 'partner_charge' || a.type === 'coin_purchase',
    ) ?? []

  return (
    <div className="space-y-4">
      <DataNotice>
        사용자–업체 연결 목록 API는 연동 예정이에요. 아래는 운영자가 확인할
        항목 골격과, 있으면 최근 활동에서 보이는 전환 신호예요.
      </DataNotice>

      <BentoGrid>
        <BentoCell span={7}>
          <WidgetCard
            title="연결된 업체"
            description="포털 담당자·SDK 연동 사용자인지 확인해요."
            action={
              <Link
                to="/partners"
                className="text-sm font-medium text-brand hover:underline"
              >
                업체 목록
              </Link>
            }
            fill
          >
            <EmptyState
              icon={<Building2 size={28} strokeWidth={1.5} />}
              title="연결 정보 없음"
              description="업체 멤버로 등록되면 역할(대표/운영자)·연결일이 여기에 표시돼요."
              actionLabel="업체로 이동"
              onAction={() => navigate('/partners')}
            />
          </WidgetCard>
        </BentoCell>

        <BentoCell span={5}>
          <WidgetCard
            title="최근 전환 신호"
            description="충전·환전·구매 활동이 있으면 업체 이슈 조사에 단서가 돼요."
            fill
          >
            {partnerActivities.length === 0 ? (
              <EmptyState
                icon={<RefreshCw size={28} strokeWidth={1.5} />}
                title="전환 활동 없음"
                description="업체 포인트 전환·구매 기록이 생기면 요약돼요."
              />
            ) : (
              <ul className="divide-y divide-border">
                {partnerActivities.map((item) => (
                  <li
                    key={`${item.at}-${item.label}`}
                    className="flex justify-between gap-3 py-2.5 text-sm"
                  >
                    <span className="text-text">{item.label}</span>
                    <span className="shrink-0 text-text-tertiary">
                      {new Date(item.at).toLocaleString('ko-KR')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </WidgetCard>
        </BentoCell>
      </BentoGrid>
    </div>
  )
}
