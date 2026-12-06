---
paths:
  - "src/shared/api/**/*.{ts,tsx}"
---

<!-- Cursor `brit-admin/.cursor/rules/p0-api.mdc`에서 이전(2026-12-06, 원본은 git 이력). 이 파일이 기준이다. -->

# Admin ↔ P0 API

백엔드 계약을 추측하지 않는다. 엔드포인트·HTTP 상태·오류 `code`는 `brit-api/docs/p0/`를 연다.

- Auth/가입: `p0-1-auth.md`, `p0-2-registration.md` (`/auth/register`, 로그인 PENDING 허용)
- Coins: `p0-3-coins.md`
- 주문: `p0-4-orders.md` (생성 시 `Idempotency-Key`)
- 매칭 폴링: `p0-5-matching.md`
- Trade: `p0-6-trade.md` (`PAYMENT_TIMEOUT` ≠ 취소, confirm 200 ≠ COMPLETED)
- 분쟁: `p0-7-disputes.md` (deny/open → DISPUTED, resolve-dispute)
- 업체·Client·CHARGE/REDEEM: `p0-partner-admin-onboarding.md`, front `docs/domains/merchant.md`
- 알림: `p0-notifications.md` · 거래내역: `p0-transactions.md` · 고객센터: front `docs/domains/support.md`

응답 래퍼 `{ success, data }` 없음. 오류는 `code`로 분기한다.
