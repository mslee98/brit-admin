# Brit Admin

Brit 서비스 운영 어드민 (React + Tailwind). Toss Admin 스타일의 **디자인 시스템(미니 TDS)** 기반으로 구성했으며, SDUI는 사용하지 않습니다.

## 실행

```bash
npm install
cp .env.example .env   # 필요 시 수정
npm run dev
```

## 환경 변수

| 변수 | 설명 | 기본 |
|------|------|------|
| `VITE_API_BASE_URL` | brit-api prefix (`/v1` 포함) | `http://localhost:3000/v1` |
| `VITE_USE_MOCK` | `true`면 `src/shared/api/*` 파사드 대부분이 로컬 mock으로 전환 | `false` (`.env.example`) |

`VITE_USE_MOCK=true` 시 users·coins·trades·orders·banks·admins·partners·disputes·audit-logs·matching-policies 등이 mock/http를 전환합니다.  
매크로·태그·권한 매트릭스·헤더 일부 지표는 `src/shared/api/mock.ts` 고정 mock입니다.

오프라인만 확인할 때: `VITE_USE_MOCK=true`

## 스택

- Vite + React + TypeScript
- Tailwind CSS v4
- React Router
- TanStack Query
- Lucide icons

## 인증 · API

로그인 필수. 미인증 시 `/login`으로 이동합니다.

1. `POST /admin/auth/login` → access/refresh 토큰을 localStorage 세션에 저장
2. 이후 요청에 `Authorization: Bearer {accessToken}`
3. `401`이면 shared refresh Promise로 `/admin/auth/refresh` 1회 재시도, 실패 시 세션 클리어 후 `/login`
4. 로그아웃: `POST /admin/auth/logout`(가능 시) + 로컬 세션 클리어

시드 계정 (brit-api):

- ID: `sysadmin`
- 비밀번호: `.env`의 `SEED_SYS_ADMIN_PASSWORD` (기본 `SysAdmin123!`)

페이지는 mock/http를 직접 쓰지 않고 파사드만 import합니다. 예:

- `src/shared/api/auth.ts`
- `src/shared/api/users.ts`
- `src/shared/api/admins.ts` / `banks.ts` / `partners.ts`
- `src/shared/api/trades.ts` / `orders.ts` / `coins.ts`
- `src/shared/api/disputes.ts` / `notifications.ts`
- `src/shared/api/audit-logs.ts` / `matching-policies.ts`

인박스는 UI가 3열 상담형이고, 분쟁 데이터는 `disputesApi` 파사드(mock/http 스위치)를 씁니다. 매크로·태그·권한은 `mock.ts`를 유지합니다.

## 화면

| 경로 | 설명 |
|------|------|
| `/login` | 관리자 로그인 |
| `/users` | 사용자 목록 |
| `/users/:userId` | 사용자 360 상세 |
| `/users/approvals` | 가입 승인 대기 (+ `?review=` Drawer) |
| `/users/approvals/:userId` | 호환용 redirect → `/users/approvals?review=` |
| `/admins` · `/admins/:adminId` | 관리자 목록 · 360 |
| `/banks` · `/banks/:bankId` | 은행 목록 · 360 |
| `/partners` · `/partners/:partnerId` | 업체 목록 · 360 |
| `/trades` · `/trades/:tradeId` | 거래 목록 · 360 |
| `/orders` · `/orders/buy\|sell/:id` | 주문 목록 · 상세 |
| `/matching-policy` | 매칭 정책 |
| `/inbox` | 상담 3열 (분쟁 `disputesApi`) |
| `/ops/macros` · `/tags` · `/roles` | 운영 (mock) |

미비·대시보드·워크벤치 백로그(AD-\*): [`docs/ops-workbench-backlog.md`](docs/ops-workbench-backlog.md).  
요약 체크는 `brit-front/docs/roadmap/backlog-checklist.md` §9b.

## 디자인 토큰

색상·타이포는 [`src/styles/tokens.css`](src/styles/tokens.css)의 CSS 변수만 사용합니다.

컴포넌트·템플릿: [`src/design-system/README.md`](src/design-system/README.md)  
UI 규칙: [`.cursor/rules/admin-ui.mdc`](.cursor/rules/admin-ui.mdc)
