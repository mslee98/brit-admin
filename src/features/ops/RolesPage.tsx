import { PageHeader, Surface } from '@/design-system'
import { opsApi } from '@/shared/api/mock'
import {
  PERMISSION_KEYS,
  PERMISSION_LABELS,
  type PermissionKey,
} from '@/shared/types/ops'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function RolesPage() {
  const queryClient = useQueryClient()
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
      role: (typeof rows)[number]['role']
      key: PermissionKey
      value: boolean
    }) => opsApi.setPermission(role, key, value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['role-permissions'] })
    },
  })

  return (
    <div className="p-[var(--space-page)]">
      <PageHeader
        title="권한"
        description="brit-api UserRoleType 기준 역할별 권한 매트릭스 (mock 토글)"
      />

      {isLoading ? (
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      ) : (
        <Surface padding={false} className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-bg">
                <th className="px-4 py-3.5 text-label font-medium text-text-secondary">
                  역할
                </th>
                {PERMISSION_KEYS.map((key) => (
                  <th
                    key={key}
                    className="px-3 py-3.5 text-center text-label font-medium text-text-secondary"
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
                    {row.role}
                  </td>
                  {PERMISSION_KEYS.map((key) => (
                    <td key={key} className="px-3 py-3.5 text-center">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--brand)]"
                        checked={row.permissions[key]}
                        disabled={toggle.isPending}
                        onChange={(e) =>
                          toggle.mutate({
                            role: row.role,
                            key,
                            value: e.target.checked,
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
    </div>
  )
}
