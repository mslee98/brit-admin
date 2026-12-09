import { ActionDialog } from './ActionDialog'
import { ActionBar } from './ActionBar'
import { ActionMenu, type ActionMenuItem } from './ActionMenu'
import { Amount } from './Amount'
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
import { BreakdownBars, type BreakdownRow } from './BreakdownBars'
import { Button, type ButtonSize, type ButtonVariant } from './Button'
import { Checklist } from './Checklist'
import {
  CompareList,
  type CompareResult,
  type CompareRow,
} from './CompareList'
import { ConfirmationModal } from './ConfirmationModal'
import { ConfirmDialog } from './ConfirmDialog'
import { DataNotice, SampleBadge } from './DataNotice'
import { DataTable, type DataTableColumn } from './DataTable'
import { DefinitionList } from './DefinitionList'
import { EmptyState } from './EmptyState'
import { FieldHint } from './FieldHint'
import { FilterChip } from './FilterChip'
import { FilterBar, Input, Select, Textarea } from './Form'
import { FunnelBar, type FunnelStep } from './FunnelBar'
import {
  CheckboxField,
  FormField,
  FormStack,
} from './FormField'
import { ImpactSummary } from './ImpactSummary'
import { KpiCard, type GoodDirection } from './KpiCard'
import { LinkCell } from './LinkCell'
import { ListDetailLayout, SIDE_PANEL_SPLIT_QUERY } from './ListDetailLayout'
import { ListError } from './ListError'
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
import { SearchInput, SEARCH_DEBOUNCE_MS } from './SearchInput'
import { Section } from './Section'
import { SidePanel } from './SidePanel'
import { SignalList, type SignalItem, type SignalLevel } from './SignalList'
import { PanelSection } from './PanelSection'
import { TableSkeleton } from './TableSkeleton'
import { DateRangeFilter } from './DateRangeFilter'
import { PanelLoadState } from './PanelLoadState'
import {
  SegmentedControl,
  type SegmentedOption,
} from './SegmentedControl'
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
import { TaskPanel } from './TaskPanel'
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
 * TrendChart는 차트 라이브러리(recharts)를 싣는다 — 첫 화면 번들에 들지 않게 여기서 내보내지 않는다.
 *   `import { TrendChart } from '@/design-system/TrendChart'`로 직접 가져온다.
 * Ops copy: Confirm 제목은 `~할까요?`, toast는 `~했어요`, 위험 조치는 danger + outcomes.
 */
export {
  ActionBar,
  ActionDialog,
  Amount,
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
  BreakdownBars,
  type BreakdownRow,
  Button,
  type ButtonSize,
  type ButtonVariant,
  CompareList,
  type CompareResult,
  type CompareRow,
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
  type DataTableColumn,
  DefinitionList,
  EmptyState,
  FieldHint,
  FilterBar,
  FilterChip,
  FunnelBar,
  type FunnelStep,
  FormField,
  FormStack,
  ImpactSummary,
  Input,
  KpiCard,
  type GoodDirection,
  LinkCell,
  ListDetailLayout,
  ListError,
  MetricWidget,
  OutcomeNotice,
  type OutcomeNoticeItem,
  PageHeader,
  Pagination,
  ReasonField,
  type ReasonFieldValue,
  RelativeTime,
  SampleBadge,
  SearchInput,
  SEARCH_DEBOUNCE_MS,
  Section,
  SidePanel,
  SignalList,
  type SignalItem,
  type SignalLevel,
  PanelSection,
  TableSkeleton,
  DateRangeFilter,
  PanelLoadState,
  SIDE_PANEL_SPLIT_QUERY,
  SegmentedControl,
  type SegmentedOption,
  Select,
  StatusBadge,
  SummaryMetricCard,
  Surface,
  Tabs,
  TaskPanel,
  Textarea,
  ToastProvider,
  useToast,
  UserSearchField,
  UserStatusBadge,
  WalletStatusBadge,
  WidgetCard,
}
