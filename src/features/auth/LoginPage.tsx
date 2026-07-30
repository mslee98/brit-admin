import { Button, Input } from '@/design-system'
import { authApi } from '@/shared/api/auth'
import { formatApiError } from '@/shared/api/types'
import { isAuthenticated } from '@/shared/auth/session'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from: string }).from !== '/login'
      ? (location.state as { from: string }).from
      : '/users'

  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (isAuthenticated()) {
    return <Navigate to="/users" replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setPending(true)
    try {
      await authApi.login(loginId.trim(), password)
      navigate(from, { replace: true })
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
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <label className="block">
            <span className="text-caption text-text-tertiary">로그인 ID</span>
            <Input
              className="mt-1"
              autoComplete="username"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              required
            />
          </label>
          <label className="block">
            <span className="text-caption text-text-tertiary">비밀번호</span>
            <Input
              className="mt-1"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" className="mt-2 w-full" disabled={pending}>
            {pending ? '로그인 중…' : '로그인'}
          </Button>
        </form>
      </div>
    </div>
  )
}
