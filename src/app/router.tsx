import { AppShell } from '@/app/AppShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { InboxPage } from '@/features/inbox/InboxPage'
import { MacrosPage } from '@/features/ops/MacrosPage'
import { RolesPage } from '@/features/ops/RolesPage'
import { TagsPage } from '@/features/ops/TagsPage'
import { ApprovalDetailPage } from '@/features/users/ApprovalDetailPage'
import { ApprovalsPage } from '@/features/users/ApprovalsPage'
import { UserDetailPage } from '@/features/users/UserDetailPage'
import { UsersPage } from '@/features/users/UsersPage'
import { AuthGate } from '@/shared/auth/AuthGate'
import { Navigate, Route, Routes } from 'react-router-dom'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AuthGate />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/users" replace />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="users/approvals" element={<ApprovalsPage />} />
          <Route
            path="users/approvals/:userId"
            element={<ApprovalDetailPage />}
          />
          <Route path="users/:userId" element={<UserDetailPage />} />
          <Route path="inbox" element={<InboxPage />} />
          <Route path="ops/macros" element={<MacrosPage />} />
          <Route path="ops/tags" element={<TagsPage />} />
          <Route path="ops/roles" element={<RolesPage />} />
          <Route path="customers" element={<Navigate to="/users" replace />} />
          <Route
            path="customers/:id"
            element={<Navigate to="/users" replace />}
          />
          <Route path="*" element={<Navigate to="/users" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}
