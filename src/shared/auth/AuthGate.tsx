import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { isAuthenticated } from '@/shared/auth/session'

export function AuthGate() {
  const location = useLocation()

  if (!isAuthenticated()) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    )
  }

  return <Outlet />
}
