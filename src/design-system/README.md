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

## Components

| Component | 용도 |
|-----------|------|
| `Button` | primary / secondary / ghost / danger |
| `Badge` / `StatusBadge` | 상태·태그 |
| `PageHeader` | 페이지 제목 + CTA |
| `BackLink` | 목록으로 돌아가기 |
| `FilterBar` | 검색·필터 툴바 (+ 초기화) |
| `Input` / `Select` / `Textarea` | 폼 |
| `DataTable` | 목록 테이블 |
| `Pagination` | 페이지 이동 |
| `LinkCell` | 테이블 드릴다운 링크 |
| `Tabs` | 360·설정 탭 |
| `Section` | 섹션 제목 + 본문 |
| `DefinitionList` | 라벨/값 키-값 |
| `Surface` | 보더 섹션 (필터 묶음·액션 패널·모달 내용) |
| `Checklist` | 승인 등 확인 체크 |
| `RelativeTime` | 경과 시간 |
| `EmptyState` | 빈 상태 |
| `ConfirmDialog` | 단순 확인 |
| `ActionDialog` | 사유 포함 위험/중요 조치 |

## Page templates

- **A List**: PageHeader → FilterBar → DataTable → Pagination
- **B Work detail**: BackLink → PageHeader → DefinitionList/Section → Actions (ActionDialog)
- **C Entity 360**: BackLink → PageHeader → Tabs → Section + DefinitionList + ActionsPanel
- **D Inbox**: full-bleed 3열 (예외)

## Layout

- Shell: full-width header + sidebar below; header/main = `--surface`, sidebar = `--bg-sidebar`

## Rules

1. Brand/상태 색·타이포는 CSS 변수만
2. 흰 캔버스에서 카드 남발 금지 — FilterBar는 border-b, Surface는 조치 패널·모달에
3. 정지/반려/탈퇴 등 위험 조치는 `ActionDialog` + 필수 사유
4. 새 화면은 위 템플릿 + 컴포넌트 조합으로만 구성
