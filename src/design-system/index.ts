import { ActionDialog } from './ActionDialog'
import { ActionMenu, type ActionMenuItem } from './ActionMenu'
import {
  Autocomplete,
  type AutocompleteOptionState,
} from './Autocomplete'
import { BackLink } from './BackLink'
import { Badge } from './Badge'
import {
  BalanceSummaryCard,
  type BalanceBreakdownItem,
} from './BalanceSummaryCard'
import { BentoCell, BentoGrid } from './BentoGrid'
import { Button } from './Button'
import { Checklist } from './Checklist'
import { ConfirmationModal } from './ConfirmationModal'
import { ConfirmDialog } from './ConfirmDialog'
import { DataNotice, SampleBadge } from './DataNotice'
import { DataTable } from './DataTable'
import { DefinitionList } from './DefinitionList'
import { EmptyState } from './EmptyState'
import { FieldHint } from './FieldHint'
import { FilterChip } from './FilterChip'
import { FilterBar, Input, Select, Textarea } from './Form'
import {
  CheckboxField,
  FormField,
  FormStack,
} from './FormField'
import { ImpactSummary } from './ImpactSummary'
import { LinkCell } from './LinkCell'
import { MetricWidget } from './MetricWidget'
import {
  OutcomeNotice,
  type OutcomeNoticeItem,
} from './OutcomeNotice'
import { PageHeader } from './PageHeader'
import { Pagination } from './Pagination'
import { RelativeTime } from './RelativeTime'
import { AdminActionDrawer, DRAWER_MOTION_MS } from './AdminActionDrawer'
import { ReasonField, type ReasonFieldValue } from './ReasonField'
import { Section } from './Section'
import {
  BankAccountStatusBadge,
  ConversationStatusBadge,
  labelBankAccountStatus,
  labelUserStatus,
  labelWalletStatus,
  StatusBadge,
  UserStatusBadge,
  WalletStatusBadge,
} from './StatusBadge'
import { SummaryMetricCard } from './SummaryMetricCard'
import { Surface } from './Surface'
import { Tabs } from './Tabs'
import { ToastProvider, useToast } from './Toast'
import { UserSearchField } from './UserSearchField'
import { WidgetCard } from './WidgetCard'

/**
 * Brit Admin mini design system
 *
 * Prefer these components over ad-hoc Tailwind color utilities.
 * Colors/typography must come from CSS variables in src/styles/tokens.css.
 *
 * Dialogs: ConfirmDialog / ConfirmationModal (단순 확인), ActionDialog (사유 필수).
 * Ops copy: Confirm 제목은 `~할까요?`, toast는 `~했어요`, 위험 조치는 danger + outcomes.
 */
export {
  ActionDialog,
  ActionMenu,
  type ActionMenuItem,
  Autocomplete,
  type AutocompleteOptionState,
  BackLink,
  Badge,
  BalanceSummaryCard,
  type BalanceBreakdownItem,
  BankAccountStatusBadge,
  BentoCell,
  BentoGrid,
  Button,
  labelBankAccountStatus,
  labelUserStatus,
  labelWalletStatus,
  Checklist,
  CheckboxField,
  ConfirmationModal,
  ConfirmDialog,
  AdminActionDrawer,
  DRAWER_MOTION_MS,
  ConversationStatusBadge,
  DataNotice,
  DataTable,
  DefinitionList,
  EmptyState,
  FieldHint,
  FilterBar,
  FilterChip,
  FormField,
  FormStack,
  ImpactSummary,
  Input,
  LinkCell,
  MetricWidget,
  OutcomeNotice,
  type OutcomeNoticeItem,
  PageHeader,
  Pagination,
  ReasonField,
  type ReasonFieldValue,
  RelativeTime,
  SampleBadge,
  Section,
  Select,
  StatusBadge,
  SummaryMetricCard,
  Surface,
  Tabs,
  Textarea,
  ToastProvider,
  useToast,
  UserSearchField,
  UserStatusBadge,
  WalletStatusBadge,
  WidgetCard,
}
