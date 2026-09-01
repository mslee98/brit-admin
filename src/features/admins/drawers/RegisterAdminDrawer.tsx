import {
  AdminActionDrawer,
  Button,
  CheckboxField,
  ConfirmDialog,
  FormField,
  FormStack,
  ImpactSummary,
  Input,
  OutcomeNotice,
  ReasonField,
  Select,
  type ReasonFieldValue,
  useToast,
} from '@/design-system'
import { adminActionCopy } from '@/features/admins/lib/adminCopy'
import { adminsApi } from '@/shared/api/admins'
import { formatApiError } from '@/shared/api/types'
import { usersApi } from '@/shared/api/users'
import type { AdminRole } from '@/shared/types/admin'
import type { AdminUserListItem } from '@/shared/types/user'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

const EMPTY_REASON: ReasonFieldValue = {
  category: 'OPS',
  detail: '',
  userMessage: '',
  internalMemo: '',
}

const REASON_CATEGORIES = [
  { value: 'OPS', label: '운영 배정' },
  { value: 'ORG', label: '조직 변경' },
  { value: 'OTHER', label: '기타' },
]

const copy = adminActionCopy.promote

export function RegisterAdminDrawer({
  open,
  onClose,
  onRegistered,
}: {
  open: boolean
  onClose: () => void
  onRegistered: (adminId: string) => void
}) {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<AdminUserListItem | null>(null)
  const [role, setRole] = useState<AdminRole>('ADMIN')
  const [adminLevel, setAdminLevel] = useState(1)
  const [isLeader, setIsLeader] = useState(false)
  const [canViewRevenue, setCanViewRevenue] = useState(false)
  const [canViewFullIdentity, setCanViewFullIdentity] = useState(false)
  const [reason, setReason] = useState(EMPTY_REASON)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState('')

  const { data: usersData, isFetching } = useQuery({
    queryKey: ['admins-register-user-search', q],
    queryFn: () => usersApi.search({ q, status: 'ACTIVE', page: 1, size: 10 }),
    enabled: open && q.trim().length >= 2,
  })

  const candidates = useMemo(() => usersData?.items ?? [], [usersData?.items])

  const register = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error('대상을 선택해 주세요.')
      return adminsApi.register({
        userId: selected.id,
        role,
        adminLevel,
        isLeader,
        canViewRevenue,
        canViewFullIdentity,
        reason: reason.detail.trim(),
      })
    },
  })

  function reset() {
    setQ('')
    setSelected(null)
    setRole('ADMIN')
    setAdminLevel(1)
    setIsLeader(false)
    setCanViewRevenue(false)
    setCanViewFullIdentity(false)
    setReason(EMPTY_REASON)
    setConfirmOpen(false)
    setError('')
  }

  function handleClose() {
    reset()
    onClose()
  }

  const canSubmit =
    Boolean(selected) && reason.detail.trim().length >= 5 && !register.isPending

  return (
    <>
      <AdminActionDrawer
        open={open}
        title={copy.drawerTitle}
        description={copy.drawerDescription}
        size="md"
        onClose={handleClose}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={handleClose}>
              취소
            </Button>
            <Button
              size="sm"
              disabled={!canSubmit}
              onClick={() => setConfirmOpen(true)}
            >
              {copy.nextLabel}
            </Button>
          </div>
        }
      >
        <FormStack gap="4">
          <OutcomeNotice items={[...copy.outcomes]} tone={copy.outcomeTone} />
          <ImpactSummary
            items={[
              {
                label: '대상',
                value: selected
                  ? `${selected.name} (${selected.loginId})`
                  : '미선택',
              },
              {
                label: '역할',
                value:
                  role === 'SYS_ADMIN' ? '시스템 관리자' : '운영 관리자',
              },
            ]}
          />
          <FormStack gap="2">
            <FormField
              label="대상 사용자 검색"
              hint={isFetching ? '검색 중이에요…' : undefined}
            >
              <Input
                placeholder="로그인 ID·이름 (2자 이상)"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setSelected(null)
                }}
              />
            </FormField>
            {q.trim().length >= 2 && !isFetching ? (
              <ul className="max-h-40 overflow-auto rounded-ds-sm border border-border">
                {candidates.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-text-tertiary">
                    검색 결과가 없어요.
                  </li>
                ) : (
                  candidates.map((user) => (
                    <li key={user.id}>
                      <button
                        type="button"
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-bg ${
                          selected?.id === user.id ? 'bg-brand-soft' : ''
                        }`}
                        onClick={() => setSelected(user)}
                      >
                        <span>
                          {user.name}{' '}
                          <span className="text-text-tertiary">
                            ({user.loginId})
                          </span>
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </FormStack>
          <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
            <FormField label="역할">
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
              >
                <option value="ADMIN">운영 관리자</option>
                <option value="SYS_ADMIN">시스템 관리자</option>
              </Select>
            </FormField>
            <FormField label="등급">
              <Select
                value={String(adminLevel)}
                onChange={(e) => setAdminLevel(Number(e.target.value))}
              >
                <option value="1">Lv.1</option>
                <option value="2">Lv.2</option>
                <option value="3">Lv.3</option>
              </Select>
            </FormField>
          </div>
          <FormStack gap="2">
            <CheckboxField
              label="리더"
              checked={isLeader}
              onChange={setIsLeader}
            />
            <CheckboxField
              label="수익 조회 권한"
              checked={canViewRevenue}
              onChange={setCanViewRevenue}
            />
            <CheckboxField
              label="신원 전체 조회 권한"
              checked={canViewFullIdentity}
              onChange={setCanViewFullIdentity}
            />
          </FormStack>
          <ReasonField
            value={reason}
            categories={REASON_CATEGORIES}
            onChange={setReason}
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </FormStack>
      </AdminActionDrawer>
      <ConfirmDialog
        open={confirmOpen}
        title={copy.confirmTitle}
        description={copy.confirmDescription}
        outcomes={[...copy.outcomes]}
        confirmLabel={copy.confirmLabel}
        error={error}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setError('')
          try {
            const result = await register.mutateAsync()
            toast.success(copy.successToast)
            setConfirmOpen(false)
            handleClose()
            onRegistered(result.id)
          } catch (e) {
            setError(formatApiError(e))
            throw e
          }
        }}
      />
    </>
  )
}
