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
| `Badge` | 상태·태그 칩 |
| `StatusBadge` / `UserStatusBadge` / `ConversationStatusBadge` | 도메인 상태 |
| `PageHeader` | 페이지 제목 + CTA |
| `Surface` | 흰 캔버스 위 보더 섹션 (필터·목록 그룹) |
| `EmptyState` | 빈 목록/선택 없음 |
| `DataTable` | 밀도 높은 테이블 |
| `FilterBar` / `Input` / `Select` / `Textarea` | 필터·폼 |
| `ConfirmDialog` | 위험 액션 확인 |

## Layout

- Shell: full-width header + sidebar below; header/main = `--surface`, sidebar = `--bg-sidebar`
- Inbox: full-bleed 3열
- 고객·운영: `PageHeader` + `Surface` 보더 섹션

## Rules

1. Brand/상태 색·타이포는 CSS 변수만
2. `Surface`는 hairline border만 — 다중 shadow 금지
3. 새 화면은 위 컴포넌트 조합으로만 구성
