# brit-admin

Brit 운영 어드민. Vite + React + TypeScript + Tailwind v4 + React Router + TanStack Query.
UI 기준은 `src/design-system/README.md`(미니 TDS). 운영 백로그 SoT는 `docs/ops-workbench-backlog.md`.

경로별 규칙은 `.claude/rules/`에 있다(Cursor `.cursor/rules/`에서 이전, 2026-12-06).
- `admin-ui.md` — `src/features/**`, `src/design-system/**`
- `api-contract.md` — `src/shared/api/**`

## 명령어

```bash
npm run dev
npm run build     # tsc -b && vite build — 타입 오류가 있으면 빌드가 깨진다
npm run lint      # oxlint
```

- `VITE_USE_MOCK=true`면 `src/shared/api/*` 파사드 대부분이 mock으로 전환된다. mock과 http 구현의 시그니처를 함께 맞춘다.
- 백엔드 계약(경로·상태 코드·오류 `code`)은 추측하지 말고 `../brit-api/docs/p0/`를 연다.
