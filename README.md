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
| `VITE_USE_MOCK` | `true`면 사용자·승인·알림·로그인을 로컬 mock으로 | `false` (`.env.example`) |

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

페이지는 mock/http를 직접 쓰지 않고 파사드만 import합니다.

- `src/shared/api/auth.ts`
- `src/shared/api/users.ts`
- `src/shared/api/notifications.ts`

인박스·매크로/태그/권한은 아직 brit-api에 없으므로 `src/shared/api/mock.ts` mock을 유지합니다.

## 화면

| 경로 | 설명 |
|------|------|
| `/login` | 관리자 로그인 |
| `/users` | 사용자 목록 |
| `/users/:userId` | 사용자 360 상세 |
| `/users/approvals` | 가입 승인 대기 |
| `/users/approvals/:userId` | 가입 승인·반려 |
| `/inbox` | 상담 3열 (mock) |
| `/ops/macros` · `/tags` · `/roles` | 운영 (mock) |

## 디자인 토큰

색상·타이포는 [`src/styles/tokens.css`](src/styles/tokens.css)의 CSS 변수만 사용합니다.

컴포넌트 목록: [`src/design-system`](src/design-system)
