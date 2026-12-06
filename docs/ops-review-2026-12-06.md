# Brit Admin 운영 처리 검토 (분쟁 · 매칭 · 고객센터 · 계좌 변경 · Coin 지급)

> **문서 상태:** v1.0 · 2026-12-06
> **범위:** `brit-admin` 코드 + 확인용 `brit-api` 서비스 로직
> **방법:** 소스 정적 분석 (런타임 E2E 미실행)
> **이전 감사:** [`ops-audit-2026-11-26.md`](./ops-audit-2026-11-26.md) — 이후 워크벤치 통합(`/workbench`)·Inquiry·충전·업체 Exchange 탭이 들어온 상태를 다시 봤다.
> **백로그:** [`ops-workbench-backlog.md`](./ops-workbench-backlog.md) §4.4 (AD-R*)

---

## 1. 결론

API 연결과 위험 조치 패턴(Drawer → 사유 → ConfirmDialog)은 대부분 갖춰져 있다. 다만 **돈이 오가는 지점에 사고로 이어질 수 있는 구멍**이 있고, 워크벤치는 7개 업무 유형 중 4개(계좌·충전·입금 초과·대사)가 "기존 화면에서 처리" 링크만 있는 상태다.

| 영역 | 처리 가능 | 한 줄 평가 |
|---|---|---|
| 분쟁 | ✅ 대부분 | 상담·증빙·판결까지 이어진다. 큐 실시간·정렬 문제 |
| 매칭 | ⚠ 조회 위주 | 관리자 개입 수단 거의 없음 |
| 고객센터 | ⚠ 부분 | 답변·종결은 됨. 이관 후 이어지는 곳이 없음 |
| 계좌 변경 | ✅ | 흐름은 맞음. 명의 확인이 약함 |
| Coin 지급 | ⚠ 위험 | 중복 지급 가능성 · 입금 대조 정보 없음 |

---

## 2. P0 — 돈·사고 위험

| ID | 문제 | 근거 | 상태 |
|---|---|---|---|
| R-1 | Coin 수동 지급 `Idempotency-Key`를 요청마다 새로 만듦 → 응답 유실 후 재시도하면 중복 지급 | `CreditCoinDrawer.tsx` (`crypto.randomUUID()` in `mutationFn`) | ✅ 2026-12-06 |
| R-2 | 분쟁 판결 "거래 상태 복구"가 "분쟁 이전 단계로" 라고 안내. 실제 RESUME은 항상 `WAITING_BUYER_PAYMENT` + `buyerReportedPaidAt=null` (`p0-7-disputes.md`) → 이미 입금한 구매자에게 재입금 유도 위험 | `DisputeWorkbenchPane.tsx` ResolvePicker, `TradeActionDrawer.tsx` | ✅ 2026-12-06 |
| R-3 | 충전 "입금 확인"에 입금자명·입금 시각·수취 계좌·메모 없음. 사유·증빙 없이 1클릭 지급. 생성자=완료자 가능(ADMIN). PENDING 취소 API·UI 없음 | `CoinPurchasesPage.tsx`, `admin-coin-purchase.controller.ts` | [ ] API 필요 |
| R-4 | 워크벤치 큐가 자동 갱신되지 않음(소켓·폴링 없음). 분쟁 소켓·SLA 배지는 미사용 `DisputeWorkspace.tsx`에만 있음. 정렬이 최신순 + 유형별 30건 창 → 오래 기다린 건이 밀려남 | `useWorkQueue.ts`, 서버 `requestedAt DESC` | ✅ 2026-12-06 (FE) |
| R-5 | 상담 이관 시 고객 시스템 메시지에 enum 원문 노출 `관련 업무로 연결했어요 (DISPUTE).` | `brit-api` `support.service.ts` escalate | [ ] API |

---

## 3. 영역별 상세

### 3.1 분쟁

**양호:** 배정 → 대화(내부 메모) → 증빙 → 판결이 한 화면. Inspector에 판매자 계좌 스냅샷·입금 선언·이벤트. 인수 확인, 작성 중 이탈 경고. 판결은 trade `resolve-dispute` 경유.

**공백**
- 판결은 리더/SYS만. 일반 관리자의 "판결 요청(상신)" 흐름 없음 → 외부 메신저 의존.
- `EVIDENCE_REQUIRED` / `IN_REVIEW` 상태 전이 CTA·API 없음. 증빙 요청이 상태에 남지 않음.
- 종결 분쟁 이력은 워크벤치에서 안 보임(서버 기본 필터 = 진행 중).
- 고액 강제 완료 이중 승인 없음(사유 5자 + Confirm만).

### 3.2 매칭 · 거래

**가능:** `PAYMENT_TIMEOUT` 늦은 입금 확인 / 미입금 확정(리더), 분쟁 전환, 분쟁 판결.

**불가:** 주문 API가 전부 `GET` — 주문 취소·일시정지, 수동 매칭, 장기 미매칭 주문 큐, `COIN_TRANSFERRING` 정체 조치(분쟁 전환뿐), `WAITING_SELLER_CONFIRMATION` 무응답 전용 조치.

**UX:** 워크벤치 "입금 초과"는 링크 stub. 매칭 시도 이력은 주문 상세 탭에서만.

### 3.3 고객센터 (Inquiry)

- 이관이 막다른 길: DISPUTE 이관은 분쟁 UUID 수동 입력. 상담에 거래가 붙어 있어도 그 거래로 분쟁을 여는 동선 없음. `REVIEW`·`INVESTIGATION`·`RECOVERY`는 받아줄 큐가 없음 → `ESCALATED`로 남음.
- 보류: 사유 없음, 해제 API 없음. 종료: 사유·결과 분류 없음.
- 헤더·`전체 업무` 탭 카운트에 상담 없음(`ops-summary` 필드 후속).
- 보상 Coin 지급을 상담 맥락에서 못 함 → User 360 이동, 지급 내역에 상담 ID 연결 없음.

### 3.4 계좌 변경

**양호:** 서버가 잠금 트랜잭션에서 PENDING→ACTIVE, 이전 ACTIVE→RETIRED + 심사 이력. 진행 중 거래는 매칭 시점 판매자 계좌 스냅샷이라 영향 없음.

**공백**
- 명의 확인: 예금주 vs 회원 실명 일치 비교 표시 없음. 계좌 인증(1원 인증·사본) 결과 없음.
- 승인 사유·메모 없음. 거절 사유 최소 2자.
- 규칙 위반: `거절(REJECTED)`·`사용 중(ACTIVE)` enum 노출(`BankAccountChangeDrawer.tsx`), `승인 관리자`에 userId 원문(`AccountReviewPanel.tsx`).
- 승인 시 "진행 중 거래 N건은 이전 계좌로 입금" 안내 없음.

### 3.5 Coin 지급

- R-1, R-3 외:
- 차감: API(`POST .../coins/debit`)는 있으나 UI는 "차감 (연동 예정)" 비활성 옵션 → 오지급 회수 수단 없음.
- 한도·이중 승인 없음. 판매 불가 Coin은 ADMIN이 금액 제한 없이 지급. 사유 1자 허용.
- 지급 Confirm이 `danger`가 아닌 primary — "돈 조치에 primary 금지" 규칙과 어긋남.

---

## 4. 공통 UI/UX

- 워크벤치 절반: 분쟁·상담·가입만 인플레이스. 계좌·충전·입금 초과·대사는 `WorkItemActionPanel` 링크.
- 헤더 지표 2개(미배정 분쟁·대사 대기)뿐. 충전·계좌·입금 초과·미배정 상담은 탭에서만.
- 알림 fallback: 알 수 없는 `USER` 이벤트를 가입 승인으로 보냄(`resolveNotificationPath.ts`).
- 로그인 후 `/users` redirect — 홈(AD-5) 전까지는 `/workbench`가 더 적합.

---

## 5. 권장 순서

1. ✅ R-1 지급 키 고정 · R-2 RESUME 문구·입금 선언 경고
2. ✅ R-4 워크벤치 큐 오래된 순 · 자동 갱신 · 분쟁 소켓 재연결
3. R-3 충전 대조 필드 · 취소 · 생성자/완료자 분리 (API)
4. Coin 차감 UI · 금액 임계 리더 승인 (API 정책)
5. 상담: 거래 기반 분쟁 열기 · 이관 대상 정리 · R-5 시스템 메시지 (API)
6. 계좌: 예금주·실명 일치 표시 · enum 제거
7. 매칭: 장기 미매칭·이전 정체 큐 · 주문 취소 정책

## 6. 변경 이력

| 날짜 | 내용 |
|---|---|
| 2026-12-06 | v1.0 — 5개 업무 영역 검토. R-1·R-2·R-4(FE) 처리 |
