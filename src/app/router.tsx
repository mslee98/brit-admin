import { AppShell } from '@/app/AppShell'
import { CustomerDetailPage } from '@/features/customers/CustomerDetailPage'
import { CustomersPage } from '@/features/customers/CustomersPage'
import { InboxPage } from '@/features/inbox/InboxPage'
import { MacrosPage } from '@/features/ops/MacrosPage'
import { RolesPage } from '@/features/ops/RolesPage'
import { TagsPage } from '@/features/ops/TagsPage'
import { Navigate, Route, Routes } from 'react-router-dom'

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/inbox" replace />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="ops/macros" element={<MacrosPage />} />
        <Route path="ops/tags" element={<TagsPage />} />
        <Route path="ops/roles" element={<RolesPage />} />
        <Route path="*" element={<Navigate to="/inbox" replace />} />
      </Route>
    </Routes>
  )
}
