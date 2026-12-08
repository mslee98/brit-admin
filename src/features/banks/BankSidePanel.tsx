import {
  Badge,
  Button,
  DefinitionList,
  PanelLoadState,
  PanelSection,
  SidePanel,
} from '@/design-system'
import {
  ActivateBankDrawer,
  DeactivateBankDrawer,
} from '@/features/banks/drawers/BankStatusDrawers'
import { EditBankDrawer } from '@/features/banks/drawers/EditBankDrawer'
import { BankIcon } from '@/features/banks/lib/BankIcon'
import {
  bankLabels,
  bankStatusLabel,
  formatDailyMaintenance,
} from '@/features/banks/lib/banksCopy'
import { banksApi } from '@/shared/api/banks'
import { canWriteBanks } from '@/shared/auth/session'
import { formatDateTime } from '@/shared/lib/utils'
import type { Bank } from '@/shared/types/bank'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

type Drawer = 'edit' | 'activate' | 'deactivate' | null

/**
 * 은행 목록 옆 패널 — 기준정보라 작업이 드물어서
 * 수정·활성/비활성은 기존 Drawer(사유 → 확인)를 그대로 연다.
 */
export function BankSidePanel({
  bankId,
  row,
  onClose,
}: {
  bankId: number
  row?: Bank
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const canWrite = canWriteBanks()
  const [drawer, setDrawer] = useState<Drawer>(null)

  const query = useQuery({
    queryKey: ['bank', bankId],
    queryFn: () => banksApi.getDetail(bankId),
  })
  const bank = query.data ?? row

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['bank', bankId] }),
      queryClient.invalidateQueries({ queryKey: ['banks'] }),
    ])
  }

  const frame = {
    label: '은행',
    eyebrow: bank ? `은행 · ${bank.code}` : '은행',
    title: bank?.name ?? '불러오는 중이에요…',
    meta: bank ? (
      <Badge tone={bank.isActive ? 'success' : 'neutral'}>
        {bankStatusLabel(bank.isActive)}
      </Badge>
    ) : null,
    onClose,
    expandTo: `/banks/${bankId}`,
  }

  if (!bank) {
    return (
      <SidePanel {...frame}>
        <PanelLoadState
          error={query.isError ? query.error : null}
          errorTitle="은행을 불러오지 못했어요"
          onRetry={() => void query.refetch()}
        />
      </SidePanel>
    )
  }

  return (
    <>
      <SidePanel
        {...frame}
        footer={
          canWrite ? (
            <>
              {bank.isActive ? (
                <Button
                  variant="dangerWeak"
                  size="lg"
                  onClick={() => setDrawer('deactivate')}
                >
                  비활성화
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => setDrawer('activate')}
                >
                  활성화
                </Button>
              )}
              <Button variant="weak" size="lg" onClick={() => setDrawer('edit')}>
                정보 수정
              </Button>
            </>
          ) : null
        }
        footerHint={canWrite ? null : <span>{bankLabels.readOnlyNotice}</span>}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <BankIcon bank={bank} size={40} />
            <p className="text-sm text-text-secondary">
              {bank.svgFilename ?? '아이콘 파일 없음'}
            </p>
          </div>

          <PanelSection title="기본 정보">
            <DefinitionList
              dense
              items={[
                { label: '은행 코드', value: <span className="font-mono">{bank.code}</span> },
                { label: '노출 순서', value: String(bank.sortOrder) },
                { label: '등록', value: formatDateTime(bank.createdAt) },
                { label: '수정', value: formatDateTime(bank.updatedAt) },
              ]}
            />
            <p className="mt-2 text-caption text-text-tertiary">
              {bankLabels.codeImmutableHint}
            </p>
          </PanelSection>

          <PanelSection title="점검">
            <DefinitionList
              dense
              items={[
                {
                  label: '일일 점검',
                  value: formatDailyMaintenance(
                    bank.dailyMaintenanceStart,
                    bank.dailyMaintenanceEnd,
                  ),
                },
                {
                  label: '정기 점검 규칙',
                  value: bank.regularMaintenanceRule ?? '—',
                },
                {
                  label: '정기 점검 시각',
                  value: formatDailyMaintenance(
                    bank.regularMaintenanceStart,
                    bank.regularMaintenanceEnd,
                  ),
                },
                { label: '사용자 안내문', value: bank.maintenanceNote ?? '—' },
              ]}
            />
          </PanelSection>
        </div>
      </SidePanel>

      <EditBankDrawer
        open={drawer === 'edit'}
        bank={bank}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <ActivateBankDrawer
        open={drawer === 'activate'}
        bank={bank}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
      <DeactivateBankDrawer
        open={drawer === 'deactivate'}
        bank={bank}
        onClose={() => setDrawer(null)}
        onDone={refresh}
      />
    </>
  )
}
