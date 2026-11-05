import {
  AdminActionDrawer,
  Button,
  ConfirmDialog,
  FormField,
  FormStack,
  Select,
  UserSearchField,
  useToast,
} from '@/design-system'
import { partnersApi } from '@/shared/api/partners'
import { formatApiError } from '@/shared/api/types'
import type { PartnerMemberRole } from '@/shared/types/partner'
import type { AdminUserListItem } from '@/shared/types/user'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

export function AssignPartnerMemberDrawer({
  open,
  partnerId,
  mode,
  onClose,
}: {
  open: boolean
  partnerId: string
  mode: 'assign' | 'reassign'
  onClose: () => void
}) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<AdminUserListItem | null>(null)
  const [role, setRole] = useState<PartnerMemberRole>('OWNER')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setSelected(null)
    setRole('OWNER')
    setConfirmOpen(false)
    setError('')
  }, [open, mode])

  const mutation = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error('사용자를 선택해 주세요.')
      const body = { userId: selected.id, role }
      return mode === 'assign'
        ? partnersApi.assignMember(partnerId, body)
        : partnersApi.reassignMember(partnerId, body)
    },
  })

  const canSubmit = Boolean(selected) && !mutation.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={mode === 'assign' ? '담당자 연결' : '담당자 재배정'}
        description={
          mode === 'assign'
            ? '이용 중인(활성) 사용자만 연결할 수 있어요. 이미 다른 업체 소속이면 재배정을 쓰세요.'
            : '기존 업체 소속을 종료하고 이 업체로 옮깁니다.'
        }
        size="lg"
        onClose={onClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => setConfirmOpen(true)}
            >
              {mode === 'assign' ? '연결' : '재배정'}
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <UserSearchField
            label="담당자 검색"
            hint="로그인 ID·이름·전화로 활성 회원을 찾아요."
            selected={selected}
            onSelect={setSelected}
            status="ACTIVE"
            resetKey={`${open}-${mode}`}
          />
          <FormField label="역할">
            <Select
              value={role}
              onChange={(e) => setRole(e.target.value as PartnerMemberRole)}
            >
              <option value="OWNER">대표</option>
              <option value="MANAGER">운영자</option>
            </Select>
          </FormField>
        </FormStack>
      </AdminActionDrawer>

      <ConfirmDialog
        open={confirmOpen}
        title={
          mode === 'assign' ? '담당자를 연결할까요?' : '담당자를 재배정할까요?'
        }
        description={
          selected
            ? `${selected.name || selected.loginId} (${selected.loginId}) · ${
                role === 'OWNER' ? '대표' : '운영자'
              }`
            : undefined
        }
        confirmLabel={mode === 'assign' ? '연결' : '재배정'}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          try {
            await mutation.mutateAsync()
            await queryClient.invalidateQueries({
              queryKey: ['partner-members', partnerId],
            })
            toast.success(
              mode === 'assign'
                ? '담당자를 연결했어요.'
                : '담당자를 재배정했어요.',
            )
            setConfirmOpen(false)
            onClose()
          } catch (err) {
            setError(formatApiError(err))
            setConfirmOpen(false)
          }
        }}
      />
    </>
  )
}
