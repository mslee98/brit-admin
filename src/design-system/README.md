# Design System

Brit Admin 공통 UI. 페이지에서 임의 hex/색상 유틸을 쓰지 말고 아래 컴포넌트와 `tokens.css` 변수를 사용하세요.

## Tokens

File: `src/styles/tokens.css` · Tailwind bridge: `@theme` in `src/index.css`. 톤은 토스 어드민(흰 캔버스 · 회색은 구분에만 · 파랑은 주요 행동 1개).

### 3단 구조

| 단계 | 예 | 누가 쓰나 |
|---|---|---|
| **1. Primitive** | `--grey-50…900` · `--blue-50…900` · `--red-*` · `--green-*` · `--orange-*` | 아무도 직접 쓰지 않음. Semantic 매핑에만 |
| **2. Semantic** | `--surface` `--bg` `--bg-subtle` `--text*` `--brand*` `--danger*` `--success*` `--warning*` `--radius-*` `--shadow-*` `--space-*` `--font-size-*` `--z-*` | 페이지·컴포넌트 |
| **3. Component** | `--control-h-*` `--input-*` `--badge-*` `--card-*` `--table-*` `--drawer-w-*` `--queue-width` `--action-bar-h` `--sla-*` | DS 컴포넌트 내부 |

색을 바꿀 땐 Semantic 매핑만 고친다. 페이지에서 hex·Tailwind 기본 팔레트(`gray-*`, `blue-*`)·정의 안 된 이름(`primary`) 금지.

### Semantic — 색 (Tailwind 유틸)

| 용도 | 토큰 → 유틸 |
|---|---|
| 캔버스·카드 | `--surface` → `bg-surface` |
| 구분 면(사이드바·보조 버튼·Segmented) | `--bg` → `bg-bg` · `--bg-subtle` → `bg-bg-subtle`(hover·표 헤더) · `--bg-pressed` |
| 글자 | `text-text`(제목) · `text-text-body`(본문) · `text-text-secondary`(라벨) · `text-text-tertiary`(보조) · `text-text-disabled` |
| 주요 행동 | `bg-brand` · `hover:bg-brand-hover` · `active:bg-brand-pressed` · 약한 강조 `bg-brand-soft` |
| 상태 | `danger` · `success` · `warning`(면) / `text-warning-strong`(흰 배경 위 글자) · 각 `*-soft` 배경 |
| 대기 시간 | `text-sla-ok` · `text-sla-warn` · `text-sla-over` |
| 차트 계열 | `--chart-1`(파랑) → `--chart-2`(코랄) → `--chart-3`(청록) **이 순서로만**, 상태색과 섞지 않는다 · 격자 `--chart-grid` · 축 글자 `--chart-axis` |

### Semantic — 형태·리듬

| 그룹 | 값 |
|---|---|
| Radius | `xs 4` · `sm 8`(컨트롤) · `md 12` · `lg 16`(카드·Dialog) · `full` → `rounded-ds-xs/sm/ds/lg/full` |
| Shadow | `sm`(Segmented 선택) · `md`(팝오버) · `lg`(Drawer·Dialog) → `shadow-ds-*`. 평면 요소는 그림자 대신 border |
| Space | 4px 그리드 `--space-1…10`, 페이지 `--space-page`(32) |
| Z-index | `sticky 10` · `dropdown 30` · `drawer 40` · `modal 50` · `toast 60` |
| Motion | `--duration-fast`(120ms, hover) · `--duration-drawer`(200ms) · `--ease-standard` · `--ease-drawer` |

### Semantic — 타이포그래피 (Pretendard)

| 토큰 | 크기 / 굵기 | 쓰임 | 유틸 |
|---|---|---|---|
| display | 28 / 700 | 업무 패널 핵심 금액 | `text-display` |
| page-title | 24 / 700 | PageHeader | `text-page-title` |
| title | 20 / 700 | Drawer·Dialog·TaskPanel 제목 | `text-title` |
| section | 17 / 600 | WidgetCard 제목 | `text-section` |
| body-lg | 15 | 탭·강조 본문 | `text-body-lg` |
| body | 14 | 기본 | `text-sm` |
| label | 13 | 표 헤더·폼 라벨·큐 보조 | `text-label` |
| caption | 12 | 배지·각주 | `text-caption` |

금액·건수는 `tabular-nums`(표 `td`는 기본 적용) 또는 `Amount` 컴포넌트.

### Component tokens

| 토큰 | 값 | 적용 |
|---|---|---|
| `--control-h-sm/md/lg` | 32 / 40 / 48 | Button `size`, Input·Select(md), Tabs(lg), Segmented |
| `--control-px-*` · `--control-font-*` · `--control-radius` | 12·16·20 / 13·14·15 / 8 | Button |
| `--input-bg` · `--input-border` · `--input-border-focus` · `--input-bg-disabled` | | Input·Select·Textarea (포커스 시 `--focus-ring`) |
| `--badge-h` · `--badge-px` · `--badge-radius` · `--badge-font` | 22 · 8 · 6 · 12 | Badge |
| `--card-padding` · `--card-radius` | 24 · 16 | WidgetCard |
| `--table-header-h` · `--table-row-h` · `--table-cell-px` · `--table-header-bg` · `--table-row-hover` | 44 · 52 · 16 | DataTable |
| `--dialog-w` · `--dialog-padding` | 400 · 24 | ConfirmDialog |
| `--drawer-w-sm/md/lg` | 420 / 520 / 720 | AdminActionDrawer `size` |
| `--nav-width` · `--header-h` · `--queue-width` · `--inspector-width` · `--action-bar-h` | 240 · 56 · 320 · 360 · 72 | Shell·Workbench·ActionBar |

### Button 변형 고르기

| variant | 모양 | 언제 |
|---|---|---|
| `primary` | 파랑 면 | 화면의 주요 확정 1개 (승인·저장) |
| `secondary` | 회색 면 | 취소·보조 |
| `weak` | 연파랑 면 | 비파괴 진입 (맡기·열기·필터 적용) |
| `ghost` | 텍스트 | 툴바·닫기 |
| `danger` | 빨강 면 | 되돌리기 어려운 확정 (거절·강제 취소·지급 확정) — Confirm 안에서만 |
| `dangerWeak` | 연빨강 면 | 위험 조치의 진입 버튼 (Drawer 열기) |

한 화면에 `primary`는 1개. 헤더와 카드에 같은 확정 버튼을 중복하지 않는다.

## Components

| Component | 용도 |
|-----------|------|
| `Button` | primary / secondary / ghost / danger |
| `Badge` / `StatusBadge` | 상태·태그 |
| `PageHeader` | 페이지 제목 + CTA |
| `BackLink` | 목록으로 돌아가기 |
| `FilterBar` | 검색·필터 툴바 (+ 초기화) |
| `DateRangeFilter` | 조회 조건 첫 줄 — 라벨 + 시작~끝 날짜 + 빠른 선택. 값은 `YYYY-MM-DD`, API 변환은 `dateRangeToApi` (`shared/lib/dateRange`) |
| `Input` / `Select` / `Textarea` | 폼 컨트롤 |
| `FormField` / `CheckboxField` / `FormStack` | 라벨+필드 간격 통일 (`--space-1`/`--space-3`). 체크박스는 `.ds-checkbox` |
| `DataTable` | 목록 테이블. 머리줄 고정(가까운 스크롤 영역 기준) — 감싸는 요소에 `overflow-hidden/auto`를 두지 않는다. 가로로 넘치면 잘리므로, 사이드 패널 분할처럼 좁을 때는 보조 열에 `hideWhenNarrow`(표 폭 48rem 미만에서 숨김)를 준다. 날짜는 `formatDateTime`(`2026.12.08 16:24`, 줄바꿈 없음) |
| `TableSkeleton` | 목록 첫 로딩 자리 (`rows`·`columns`) — 문장 대신 써서 레이아웃이 뛰지 않게 |
| `Pagination` | 페이지 번호(처음·끝·현재 ±2, `…`) + 이전/다음 + 총 건수 |
| `LinkCell` | 테이블 드릴다운 링크 |
| `Tabs` | 360·설정 탭 (`count`로 라벨 옆 숫자 Badge) |
| `ActionMenu` | 헤더 관리 작업 등 경량 드롭다운 메뉴. 패널 하단에서는 `side="top"`. Esc는 메뉴만 닫는다 |
| `FilterChip` | 목록 칩 — `onClick`(큐 토글) / `onRemove`(해제) / 둘 다 없으면 읽기 전용 |
| `AdminActionDrawer` | 운영 조치 Drawer (사유·Confirm과 조합) |
| `ReasonField` | 조치 사유 입력 (서버 저장 필드만 정직하게 표기) |
| `Section` | 섹션 제목 + 본문 (카드 없이 제목만 필요할 때) |
| `WidgetCard` | Entity 360 개요·벤토 셀용 카드 (제목·액션·본문) |
| `BentoGrid` / `BentoCell` | 12열 벤토 레이아웃 (`span`으로 너비) |
| `DefinitionList` | 라벨/값 키-값 |
| `Surface` | 보더 섹션 (필터 묶음·액션 패널·모달 내용) |
| `Checklist` | 승인 등 확인 체크 |
| `RelativeTime` | 경과 시간 |
| `EmptyState` | 빈 상태 |
| `ConfirmDialog` | 단순 확인. `outcomes`로 결과 불릿 가능 (신규 기본) |
| `ConfirmationModal` | ConfirmDialog 구형 alias — `outcomes` 타입 미지원. 신규는 ConfirmDialog만 |
| `ActionDialog` | 사유 포함 모달 (레거시). 신규 위험 조치는 AdminActionDrawer + ConfirmDialog |
| `OutcomeNotice` | Drawer·Confirm용 "이 조치를 하면" 결과 안내 |
| `FieldHint` | disabled·제한 사유 인라인 안내 |
| `SummaryMetricCard` | 목록 상단 요약 지표(클릭 필터) |
| `MetricWidget` | 상세 상단 대시보드 KPI(아이콘·힌트·드릴다운) |
| `KpiCard` | 대시보드 핵심 수치 — 값 · 직전 대비 ▲▼(`goodDirection`으로 나쁜 방향 빨강·좋은 방향 초록, 직전 0·없음은 '—') · 보조 줄 · `to`(기간 필터를 실제로 받는 목록만) |
| `SignalList` | 문제 신호·감시 — 위험→주의→알림→정상 순, 아이콘+등급 글자, [보기] 링크만(처리 버튼 없음). `hideOk`면 없을 때 "이상 없어요" |
| `FunnelBar` | 단계별 남은 건수 + 앞 단계 대비 전환율, 가장 많이 빠지는 단계 배지 |
| `BreakdownBars` | 사유·결말별 가로 막대 (건수·비중, 금액은 보조 줄) |
| `TrendChart` | 기간 추이 (Recharts) — 막대(쌓기)+선, **축 하나**(단위가 다르면 보기 전환으로 나눈다), 계열 최대 3, 범례·툴팁·**표 보기**. recharts를 싣기 때문에 `index.ts`에서 내보내지 않는다 — `@/design-system/TrendChart`에서 직접 가져와 지연 로딩 화면에만 들게 한다 |
| `BalanceSummaryCard` | 자산 잔액 요약(총액 + 분해 + 메타). Coin·포인트 등 단위만 주입 |
| `ListDetailLayout` / `SidePanel` | 목록 + 비모달 사이드 패널. 대상 하나를 보면서 고치는 조치용 (가입 승인·사용자·업체 결과 확인·업체·관리자·은행·거래·주문·충전). 생성·필터처럼 목록 맥락이 없으면 `AdminActionDrawer` |
| `PanelSection` | 사이드 패널 본문 구획 (구분선 + 제목, `aside`·`sample`) |
| `SearchInput` | 목록 검색 — 300ms 디바운스, Enter 즉시, Esc·× 지우기. `useListParams`와 함께 |
| `ListError` | 목록 조회 실패 + [다시 시도]. "없어요"와 구분 |
| `DataNotice` / `SampleBadge` | 페이지 범위·샘플/미연동 데이터 고지 |
| `SegmentedControl` | 2~4개 중 하나 선택 (담당 범위·보기 전환·이관 대상). 탭(화면 전환)·FilterChip(다중)과 구분 |
| `Amount` | 금액 표기 단일화 — 단위·부호·자릿수 정렬. `size="display"`는 업무 패널 핵심 금액 |
| `CompareList` | 판정 근거 표 — 신청 ↔ 기준 값과 일치/불일치 배지. 눈으로 비교하게 두지 않는다 |
| `TaskPanel` | 판정형 업무 1건 틀: 요약(eyebrow·title·meta·highlight) → 근거 → `actions` |
| `ActionBar` | 업무 패널 하단 고정 확정 영역. 확정 버튼은 여기 한 곳에만 |
| `ToastProvider` / `useToast` | `push` + `success` / `error` / `info` |

## Page templates

- **A List (조회)**: PageHeader(**제목만**) → FilterBar → DataTable → Pagination
  - 설명 문장·개발 상태 안내 배너·'현재 페이지' 요약 카드를 두지 않는다. 표가 첫 화면에 바로 보여야 한다
  - 상세로 가는 길은 **파란 링크(`LinkCell`) 하나**. 같은 행에 `onRowClick`·'더보기' 열을 겹쳐 두지 않는다
  - 금액·건수 열은 `align: 'right'` (자릿수 정렬은 `td` 전역 `tabular-nums`)
  - 미연동·샘플 열은 지운다. 꼭 보여야 하면 `SampleBadge`
  - 요약 수치는 **서버 집계 값**만. 페이지 데이터를 세서 만든 숫자는 쓰지 않는다
  - 검색어·필터·페이지는 `useListParams`(URL), 검색은 `SearchInput`, 쿼리는 `placeholderData: keepPreviousData` + `DataTable stale`, 실패는 `ListError`
- **B Work detail**: BackLink → PageHeader → DefinitionList/`Surface` → Actions (`AdminActionDrawer` + Confirm). 주문 상세처럼 조회 중심이면 Tabs + Surface만으로도 가능.
- **C Entity 360**: BackLink → PageHeader → `MetricWidget` row → Tabs → **개요**는 `BentoGrid` + `WidgetCard`; 부가 탭은 Surface/DataTable 허용. 위험 조치는 헤더 `ActionMenu` (+ Drawer). `SummaryMetricCard`는 서버 지표(예: 업체 결과 확인 `getReconMetrics`)에만 쓴다.
- **D Workbench — 대화형** (분쟁·상담): 큐(`--queue-width`) | 대화 | Inspector(`--inspector-width`, 1280px 미만은 시트)
- **E Workbench — 판정형** (가입·계좌·충전·입금 초과·업체 결과 확인): 큐 | `TaskPanel`(요약 → `CompareList`·이력 → `ActionBar`[거절][승인]) → 처리 후 자동 다음 건
- **G Dashboard**: PageHeader(제목 · 집계 시각) → Tabs(회원·업체) → 기간(`PeriodPicker`, URL) → `KpiCard` 줄 → `BentoGrid` + `WidgetCard` 영역. 영역마다 쿼리·로딩·`ListError`를 따로 둔다. 확정·처리 버튼은 두지 않고 [보기] 링크만
- **F List + Side panel**: `ListDetailLayout` → 목록(`DataTable selectedKey keyboardNav`) + `SidePanel`(보기 → 작업 단계 `onBack` → 확인 창). 선택은 URL(`useListParams` `keepPage`). 작업이 잦은 목록은 패널 안 단계로, 드문 관리 작업(업체·관리자·은행)은 하단 [관리 작업 ▾] → 360과 같은 Drawer

## Layout

- Shell: full-width header + sidebar below; header/main = `--surface`, sidebar = `--bg-sidebar`

## Rules

1. Brand/상태 색·타이포는 CSS 변수만
2. 흰 캔버스에서 카드 남발 금지 — FilterBar는 border-b, Surface는 조치 패널·모달. **예외**: Entity 360 개요 탭은 `BentoGrid` + `WidgetCard`로 구성
3. 정지/반려/탈퇴 등 위험 조치는 `AdminActionDrawer` + 필수 사유 + `ConfirmDialog`(`danger` + `outcomes`)
4. 새 화면은 위 템플릿 + 컴포넌트 조합으로만 구성
5. 확인창 제목은 `~할까요?`, toast는 해요체 과거(`~했어요`)
6. 위험 조치는 `danger` + `outcomes`에 되돌리기 경로를 명시
7. `DataNotice`는 **행동을 바꾸는 경고**(데이터가 잘렸다·정책이 소급되지 않는다·샘플이다)에만. 화면 사용법·개발 진행 상황은 쓰지 않는다
8. 사이드바 선택 상태는 배경 없이 파란 글자, 그룹명은 caption 크기 (조용한 틀)
9. UI 용어: 코드 `CoinLot` → 「들어온 Coin」, ledger → 「내역」, device session → 「로그인 기기」 (영문 enum 금지)
