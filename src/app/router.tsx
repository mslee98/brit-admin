import { AppShell } from '@/app/AppShell'
import { LoginPage } from '@/features/auth/LoginPage'
import { AdminDetailPage } from '@/features/admins/AdminDetailPage'
import { AdminsPage } from '@/features/admins/AdminsPage'
import { BankDetailPage } from '@/features/banks/BankDetailPage'
import { BanksPage } from '@/features/banks/BanksPage'
import { PartnerDetailPage } from '@/features/partners/PartnerDetailPage'
import { PartnersPage } from '@/features/partners/PartnersPage'
import { ReconciliationDetailPage } from '@/features/partners/ReconciliationDetailPage'
import { PartnerSettlementStatementPage } from '@/features/partners/PartnerSettlementStatementPage'
import { ReconciliationsPage } from '@/features/partners/ReconciliationsPage'
import { InboxPage } from '@/features/inbox/InboxPage'
import { WorkbenchPage } from '@/features/workbench/WorkbenchPage'
import { MacrosPage } from '@/features/ops/MacrosPage'
import { RolesPage } from '@/features/ops/RolesPage'
import { TagsPage } from '@/features/ops/TagsPage'
import {
  BuyOrderDetailPage,
  SellOrderDetailPage,
} from '@/features/p2p/OrderDetailPages'
import { MatchingPolicyPage } from '@/features/p2p/MatchingPolicyPage'
import { OrdersPage } from '@/features/p2p/OrdersPage'
import { TradeDetailPage } from '@/features/p2p/TradeDetailPage'
import { TradesPage } from '@/features/p2p/TradesPage'
import { CoinPurchasesPage } from '@/features/coins/CoinPurchasesPage'
import { ApprovalsPage } from '@/features/users/ApprovalsPage'
import { BankChangesPage } from '@/features/users/BankChangesPage'
import { UserDetailPage } from '@/features/users/UserDetailPage'
import { UsersPage } from '@/features/users/UsersPage'
import { AuthGate } from '@/shared/auth/AuthGate'
import { homePath } from '@/shared/auth/session'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'

// 대시보드는 차트 라이브러리를 싣는다 — 첫 화면(워크벤치) 번들에 넣지 않는다
const DashboardLayout = lazy(() =>
  import('@/features/dashboard/DashboardLayout').then((m) => ({
    default: m.DashboardLayout,
  })),
)
const MemberDashboardPage = lazy(() =>
  import('@/features/dashboard/MemberDashboardPage').then((m) => ({
    default: m.MemberDashboardPage,
  })),
)
const PartnerDashboardPage = lazy(() =>
  import('@/features/dashboard/PartnerDashboardPage').then((m) => ({
    default: m.PartnerDashboardPage,
  })),
)

/** `/` — 역할별 첫 화면 (D-1). 렌더 시점 세션으로 정한다 */
function HomeRedirect() {
  return <Navigate to={homePath()} replace />
}

function ApprovalDetailRedirect() {
  const { userId = '' } = useParams()
  return (
    <Navigate
      to={`/users/approvals?review=${encodeURIComponent(userId)}`}
      replace
    />
  )
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AuthGate />}>
        <Route element={<AppShell />}>
          <Route index element={<HomeRedirect />} />
          <Route
            path="dashboard"
            element={
              <Suspense fallback={null}>
                <DashboardLayout />
              </Suspense>
            }
          >
            <Route index element={<Navigate to="members" replace />} />
            <Route path="members" element={<MemberDashboardPage />} />
            <Route path="partners" element={<PartnerDashboardPage />} />
          </Route>
          <Route path="users" element={<UsersPage />} />
          <Route path="users/approvals" element={<ApprovalsPage />} />
          <Route
            path="users/approvals/:userId"
            element={<ApprovalDetailRedirect />}
          />
          <Route path="users/bank-changes" element={<BankChangesPage />} />
          <Route path="users/:userId" element={<UserDetailPage />} />
          <Route path="admins" element={<AdminsPage />} />
          <Route path="admins/:adminId" element={<AdminDetailPage />} />
          <Route path="banks" element={<BanksPage />} />
          <Route path="banks/:bankId" element={<BankDetailPage />} />
          <Route path="partners" element={<PartnersPage />} />
          <Route
            path="partners/reconciliations"
            element={<ReconciliationsPage />}
          />
          <Route
            path="partners/:partnerId/exchanges/:exchangeId/recon"
            element={<ReconciliationDetailPage />}
          />
          <Route
            path="partners/:partnerId/settlements/:statementId"
            element={<PartnerSettlementStatementPage />}
          />
          <Route path="partners/:partnerId" element={<PartnerDetailPage />} />
          <Route path="trades" element={<TradesPage />} />
          <Route path="trades/:tradeId" element={<TradeDetailPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="coin-purchases" element={<CoinPurchasesPage />} />
          <Route path="orders/buy/:orderId" element={<BuyOrderDetailPage />} />
          <Route path="orders/sell/:orderId" element={<SellOrderDetailPage />} />
          <Route path="matching-policy" element={<MatchingPolicyPage />} />
          <Route path="workbench" element={<WorkbenchPage />} />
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
