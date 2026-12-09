import { Button, FormField, FormStack, Input } from '@/design-system'
import { authApi } from '@/shared/api/auth'
import { formatApiError } from '@/shared/api/types'
import { homePath, isAuthenticated } from '@/shared/auth/session'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  // 로그인 전에 가려던 주소 — 없으면 역할별 첫 화면(homePath, 로그인 뒤에 정해진다)
  const from =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from: string }).from !== '/login'
      ? (location.state as { from: string }).from
      : null

  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (isAuthenticated()) {
    // 로그인 직후 다시 그려질 때도 여기로 온다 — 가려던 주소를 잃지 않게 from이 먼저
    return <Navigate to={from ?? homePath()} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setPending(true)
    try {
      await authApi.login(loginId.trim(), password)
      navigate(from ?? homePath(), { replace: true })
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-ds border border-border bg-surface p-8">
        <div className="mb-6">
          <p className="text-lg font-bold tracking-tight text-text">
            Brit <span className="font-medium text-text-tertiary">Admin</span>
          </p>
          <h1 className="mt-3 text-xl font-semibold text-text">로그인</h1>
          <p className="mt-1 text-sm text-text-secondary">
            관리자 계정으로 로그인해 주세요.
          </p>
        </div>
        <form onSubmit={onSubmit}>
          <FormStack gap="3">
            <FormField label="로그인 ID">
              <Input
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                required
              />
            </FormField>
            <FormField label="비밀번호">
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>
            {error ? <p className="text-sm text-danger">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? '로그인 중…' : '로그인'}
            </Button>
          </FormStack>
        </form>
      </div>
    </div>
  )
}
