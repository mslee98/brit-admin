import { usersApi } from '@/shared/api/users'
import { formatPhone } from '@/shared/lib/utils'
import type { AdminUserListItem, UserStatus } from '@/shared/types/user'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Autocomplete } from './Autocomplete'
import { Badge } from './Badge'
import { Button } from './Button'
import { FormField, FormStack } from './FormField'
import { UserStatusBadge } from './StatusBadge'

const MIN_QUERY = 2

type Props = {
  label?: string
  hint?: string
  selected: AdminUserListItem | null
  onSelect: (user: AdminUserListItem | null) => void
  status?: UserStatus
  resetKey?: string | number | boolean
  disabled?: boolean
  className?: string
}

/**
 * 회원 자동완성 검색 필드.
 * 입력 중 인풋 아래 패널에 이름·로그인 ID·닉네임·전화·상태를 보여 줘요.
 */
export function UserSearchField({
  label = '사용자 검색',
  hint = '로그인 ID·이름·전화로 검색해요. 2글자 이상 입력하세요.',
  selected,
  onSelect,
  status = 'ACTIVE',
  resetKey,
  disabled = false,
  className,
}: Props) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    setQuery('')
    onSelect(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey])

  const trimmed = query.trim()
  const canSearch = !disabled && trimmed.length >= MIN_QUERY && !selected

  const { data, isFetching, isError } = useQuery({
    queryKey: ['user-search-field', trimmed, status],
    queryFn: () =>
      usersApi.search({
        q: trimmed,
        status,
        page: 1,
        size: 10,
      }),
    enabled: canSearch,
  })

  const results = data?.items ?? []

  function handleQueryChange(next: string) {
    setQuery(next)
    if (selected) onSelect(null)
  }

  function clearSelection() {
    onSelect(null)
    setQuery('')
  }

  const fieldHint = (() => {
    if (disabled) return undefined
    if (selected) return undefined
    if (isFetching) return '검색 중이에요…'
    if (trimmed.length > 0 && trimmed.length < MIN_QUERY) {
      return `${MIN_QUERY}글자 이상 입력해 주세요.`
    }
    if (isError) return '검색에 실패했어요. 잠시 후 다시 시도해 주세요.'
    return hint
  })()

  return (
    <FormStack gap="3" className={className}>
      <FormField label={label} hint={fieldHint}>
        <Autocomplete
          query={query}
          onQueryChange={handleQueryChange}
          options={results}
          getOptionKey={(user) => user.id}
          isLoading={isFetching}
          disabled={disabled || Boolean(selected)}
          forceClosed={Boolean(selected) || trimmed.length < MIN_QUERY}
          minQueryLength={MIN_QUERY}
          placeholder="예: hong12, 홍길동, 010…"
          emptyText="조건에 맞는 사용자가 없어요."
          loadingText="회원을 찾는 중이에요…"
          onSelect={(user) => {
            onSelect(user)
            setQuery(user.loginId)
          }}
          renderOption={(user) => (
            <>
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-text">
                  {user.name || '이름 없음'}
                </span>
                <UserStatusBadge status={user.status} />
                {user.nickname ? (
                  <Badge tone="neutral">@{user.nickname}</Badge>
                ) : null}
              </span>
              <span className="mt-0.5 text-sm text-text-secondary">
                {user.loginId}
                <span className="text-text-tertiary">
                  {' '}
                  · {formatPhone(user.phoneE164)}
                </span>
              </span>
            </>
          )}
        />
      </FormField>

      {selected ? (
        <SelectedUserCard user={selected} onClear={clearSelection} />
      ) : null}
    </FormStack>
  )
}

function SelectedUserCard({
  user,
  onClear,
}: {
  user: AdminUserListItem
  onClear: () => void
}) {
  return (
    <div className="rounded-ds-sm border border-border bg-bg px-3 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-text">
              {user.name || '이름 없음'}
            </p>
            <UserStatusBadge status={user.status} />
          </div>
          <p className="text-sm text-text-secondary">
            {user.loginId}
            {user.nickname ? ` · @${user.nickname}` : ''}
          </p>
          <p className="text-sm text-text-tertiary">
            {formatPhone(user.phoneE164)}
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          다시 검색
        </Button>
      </div>
    </div>
  )
}
