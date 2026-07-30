# Brit Admin

Brit 서비스 운영 어드민 (React + Tailwind). Toss Admin 스타일의 **디자인 시스템(미니 TDS)** 기반으로 구성했으며, SDUI는 사용하지 않습니다.

## 실행

```bash
npm install
npm run dev
```

## 스택

- Vite + React + TypeScript
- Tailwind CSS v4
- React Router
- TanStack Query / Table 패턴(DataTable)
- Lucide icons

## 데이터

현재는 **mock** (`src/shared/api/mock.ts`, `src/mocks/data.ts`)입니다.

- 사용자 필드/역할은 인접 [`brit-api`](../brit-api) 스키마에 맞춤  
  (`UserStatus`, `UserRoleType`, profile 필드)
- 채팅·매크로·태그 API는 brit-api에 아직 없으므로 admin 전용 mock 도메인
- 매크로/태그/권한은 `localStorage`에 유지
- 향후 HTTP 연동 자리: `httpApi` in `src/shared/api/mock.ts` (`VITE_API_BASE_URL`)

## 화면

| 경로 | 설명 |
|------|------|
| `/inbox` | 상담 3열 (큐 / 채팅 / 고객 컨텍스트) |
| `/customers` | 고객 목록 |
| `/customers/:id` | 고객 상세 + 상담 이력 |
| `/ops/macros` | 퀵 답변 매크로 |
| `/ops/tags` | 태그 |
| `/ops/roles` | 역할 권한 매트릭스 |

## 디자인 토큰

색상·타이포는 [`src/styles/tokens.css`](src/styles/tokens.css)의 CSS 변수만 사용합니다.  
모니터링 후 수정할 때는 이 파일만 바꾸면 됩니다.

컴포넌트 목록: [`src/design-system`](src/design-system)

## 인증

1차는 로그인 없이 mock 세션(`CS_OPERATOR`, 김상담)으로 진입합니다.  
이후 brit-api `POST /v1/auth/login` + JWT Bearer 연동 예정입니다.
