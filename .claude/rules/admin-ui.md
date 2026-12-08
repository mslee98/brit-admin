---
paths:
  - "src/features/**/*.{ts,tsx}"
  - "src/design-system/**/*.{ts,tsx}"
---

<!-- Cursor `brit-admin/.cursor/rules/admin-ui.mdc`에서 이전(2026-12-06, 원본은 git 이력). 이 파일이 기준이다. -->

# Brit Admin UI

Source of truth: `src/design-system/README.md`.

## Must

- Use design-system components (`Button`, `DataTable`, `WidgetCard`, `BentoGrid`, `MetricWidget`, `SummaryMetricCard`, `OutcomeNotice`, `ConfirmDialog`, `AdminActionDrawer`, `ReasonField`). Do not hand-roll tables or danger confirms.
- Risk actions (정지/탈퇴/폐기/강제 완료 등): Drawer + required reason (`detail`) + ConfirmDialog with `danger` + `outcomes` (include undo path when possible).
- Toast: 해요체 past (`~했어요`). Confirm title: `~할까요?`.
- User-facing labels: Korean via copy helpers. Never show raw enums (`ACTIVE`, `PENDING_APPROVAL`, `ADMIN_CREDIT`, etc.).
- Entity 360: BackLink → PageHeader → MetricWidget row → Tabs → overview `BentoGrid` + `WidgetCard` (non-overview tabs may use Surface/DataTable). Put dangerous actions in `ActionMenu` (or one primary recovery CTA). Prefer management CTAs in the header menu over duplicating them in overview widgets.
- Sample / mock / provisional data: `DataNotice` + `SampleBadge`. Do not look like live success.
- UI copy glossary: `CoinLot` → 들어온 Coin; ledger → 내역; device session → 로그인 기기; reconciliation(대사) → 업체 결과 확인 (sync → 업체에 다시 조회, settle → 업체 결과로 확정).

## Avoid

- Duplicate danger buttons in header and overview widgets.
- Primary styling on irreversible money/key actions.
- Claiming "감사 로그용" for fields not sent to the API.
- Dead buttons without handlers.
