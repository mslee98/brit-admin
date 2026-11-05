import {
  ConfirmDialog,
  DataNotice,
  PageHeader,
  SampleBadge,
  Surface,
} from '@/design-system'
import { opsApi } from '@/shared/api/mock'
import {
  PERMISSION_KEYS,
  PERMISSION_LABELS,
  type PermissionKey,
} from '@/shared/types/ops'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

function roleLabel(role: string): string {
  if (role === 'SYS_ADMIN') return '시스템 관리자'
  if (role === 'ADMIN') return '운영 관리자'
  if (role === 'USER') return '일반 사용자'
  return role
}

type PendingToggle = {
  role: string
  key: PermissionKey
  value: boolean
  label: string
}

export function RolesPage() {
  const queryClient = useQueryClient()
  const [pending, setPending] = useState<PendingToggle | null>(null)
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['role-permissions'],
    queryFn: () => opsApi.listRolePermissions(),
  })

  const toggle = useMutation({
    mutationFn: ({
      role,
      key,
      value,
    }: {
      role: string
      key: PermissionKey
      value: boolean
    }) =>
      opsApi.setPermission(
        role as (typeof rows)[number]['role'],
        key,
        value,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['role-permissions'] })
      setPending(null)
    },
  })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="권한"
        description="역할별 메뉴·조치 권한을 확인해요."
      />
      <DataNotice className="mb-4">
        이 화면은 <SampleBadge className="align-middle">샘플</SampleBadge>{' '}
        데이터예요. 체크를 바꿔도 실제 운영 권한에는 반영되지 않아요.
      </DataNotice>

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중이에요…</p>
      ) : (
        <Surface padding={false} className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-bg">
                <th className="px-4 py-3.5 text-sm font-medium text-text-secondary">
                  역할
                </th>
                {PERMISSION_KEYS.map((key) => (
                  <th
                    key={key}
                    className="px-3 py-3.5 text-center text-sm font-medium text-text-secondary"
                  >
                    {PERMISSION_LABELS[key]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.role}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-4 py-3.5 font-medium text-text">
                    {roleLabel(row.role)}
                  </td>
                  {PERMISSION_KEYS.map((key) => (
                    <td key={key} className="px-3 py-3.5 text-center">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--brand)]"
                        checked={row.permissions[key]}
                        disabled={toggle.isPending}
                        aria-label={`${roleLabel(row.role)} · ${PERMISSION_LABELS[key]}`}
                        onChange={(e) =>
                          setPending({
                            role: row.role,
                            key,
                            value: e.target.checked,
                            label: `${roleLabel(row.role)} · ${PERMISSION_LABELS[key]}`,
                          })
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title="샘플 권한을 바꿀까요?"
        description={
          pending
            ? `${pending.label}을(를) ${pending.value ? '허용' : '차단'}으로 바꿀게요. 실제 운영에는 반영되지 않아요.`
            : undefined
        }
        confirmLabel="샘플만 변경"
        outcomes={[
          '이 변경은 브라우저 샘플 저장소에만 남아요.',
          'brit-api 실제 권한과는 연결되지 않아요.',
        ]}
        onClose={() => setPending(null)}
        onConfirm={async () => {
          if (!pending) return
          await toggle.mutateAsync(pending)
        }}
      />
    </div>
  )
}
