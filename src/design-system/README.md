# Design System

Brit Admin 공통 UI. 페이지에서 임의 hex/색상 유틸을 쓰지 말고 아래 컴포넌트와 `tokens.css` 변수를 사용하세요.

## Tokens

- File: `src/styles/tokens.css` (Toss Admin aligned)
- Tailwind bridge: `@theme` in `src/index.css`

### Color

| Token | 용도 |
|-------|------|
| `--surface` | 헤더·메인 캔버스 (동일 흰색 `#fff`) |
| `--bg` / `--bg-sidebar` | 사이드바·테이블 헤더·hover 등 muted `#f2f4f6` |
| `--text` | 제목 `#191f28` |
| `--text-body` | 본문·테이블 셀 `#333d4b` |
| `--text-secondary` / `--text-tertiary` | 라벨·보조 |
| `--brand` | `#3182f6` |

### Typography

| Token | 값 |
|-------|-----|
| `--font-size-page-title` | 24px / weight 700 |
| `--font-size-section` | 17px / weight 600 |
| `--font-size-body` | 14px |
| `--font-size-label` | 13px |
| `--font-size-caption` | 12px |

### Spacing

| Token | 값 | 용도 |
|-------|-----|------|
| `--space-1` | 4px | 라벨↔컨트롤, 힌트 |
| `--space-2` | 8px | FilterBar·체크박스 인라인 |
| `--space-3` | 12px | 필드↔필드 (`FormStack` 기본) |
| `--space-4` | 16px | Drawer 섹션 리듬 |
| `--space-6` / `--space-card` | 24px | 섹션·카드 |
| `--space-page` | 32px | 페이지 패딩 |

폼은 `FormStack` + `FormField`만 사용하고, 페이지에서 `mt-3`/`space-y-1` 등 임의 간격을 쓰지 마세요.


## Components

| Component | 용도 |
|-----------|------|
| `Button` | primary / secondary / ghost / danger |
| `Badge` / `StatusBadge` | 상태·태그 |
| `PageHeader` | 페이지 제목 + CTA |
| `BackLink` | 목록으로 돌아가기 |
| `FilterBar` | 검색·필터 툴바 (+ 초기화) |
| `Input` / `Select` / `Textarea` | 폼 컨트롤 |
| `FormField` / `CheckboxField` / `FormStack` | 라벨+필드 간격 통일 (`--space-1`/`--space-3`) |
| `DataTable` | 목록 테이블 |
| `Pagination` | 페이지 이동 |
| `LinkCell` | 테이블 드릴다운 링크 |
| `Tabs` | 360·설정 탭 (`count`로 라벨 옆 숫자 Badge) |
| `ActionMenu` | 헤더 관리 작업 등 경량 드롭다운 메뉴 |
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
| `BalanceSummaryCard` | 자산 잔액 요약(총액 + 분해 + 메타). Coin·포인트 등 단위만 주입 |
| `DataNotice` / `SampleBadge` | 페이지 범위·샘플/미연동 데이터 고지 |
| `ToastProvider` / `useToast` | `push` + `success` / `error` / `info` |

## Page templates

- **A List**: PageHeader → FilterBar → DataTable → Pagination
- **B Work detail**: BackLink → PageHeader → DefinitionList/`Surface` → Actions (`AdminActionDrawer` + Confirm). 주문 상세처럼 조회 중심이면 Tabs + Surface만으로도 가능.
- **C Entity 360**: BackLink → PageHeader → `MetricWidget` row → Tabs → **개요**는 `BentoGrid` + `WidgetCard`; 부가 탭은 Surface/DataTable 허용. 위험 조치는 헤더 `ActionMenu` (+ Drawer). 목록 필터 KPI는 `SummaryMetricCard` 유지.
- **D Inbox**: full-bleed 3열 (예외)

## Layout

- Shell: full-width header + sidebar below; header/main = `--surface`, sidebar = `--bg-sidebar`

## Rules

1. Brand/상태 색·타이포는 CSS 변수만
2. 흰 캔버스에서 카드 남발 금지 — FilterBar는 border-b, Surface는 조치 패널·모달. **예외**: Entity 360 개요 탭은 `BentoGrid` + `WidgetCard`로 구성
3. 정지/반려/탈퇴 등 위험 조치는 `AdminActionDrawer` + 필수 사유 + `ConfirmDialog`(`danger` + `outcomes`)
4. 새 화면은 위 템플릿 + 컴포넌트 조합으로만 구성
5. 확인창 제목은 `~할까요?`, toast는 해요체 과거(`~했어요`)
6. 위험 조치는 `danger` + `outcomes`에 되돌리기 경로를 명시
7. UI 용어: 코드 `CoinLot` → 「들어온 Coin」, ledger → 「내역」, device session → 「로그인 기기」 (영문 enum 금지)
