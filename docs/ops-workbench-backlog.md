# Admin 운영 워크벤치 · 대시보드 백로그

> **문서 상태:** Draft v1.0 · 2026-11-25  
> **범위:** `brit-admin` + `brit-api` Admin 계약  
> **목적:** API 대비 미비·부재 화면을 고정하고, “한 페이지에서 관련 업무 + 한눈에 보는 지표 + 실시간” 방향을 이슈 단위로 쪼갠다.  
> **체크리스트 요약:** [`brit-front/docs/roadmap/backlog-checklist.md`](../../brit-front/docs/roadmap/backlog-checklist.md) §9b (AD-*)  
> **UI 규칙:** [`src/design-system/README.md`](../src/design-system/README.md) · `.claude/rules/admin-ui.md`  
>  
> **관련 문서 (2026-11-26):**  
> - 운영 감사: [`ops-audit-2026-11-26.md`](./ops-audit-2026-11-26.md)  
> - 처리 검토(12-06): [`ops-review-2026-12-06.md`](./ops-review-2026-12-06.md)  
> - Phase 2 UX·IA 설계: [`ops-phase2-ux-design.md`](./ops-phase2-ux-design.md)  
> - 문서 인덱스: [`README.md`](./README.md)

---

## 1. 원칙

1. **API 있음 ≠ Admin 완료.** 사용자앱·포털·Admin 승인 API가 있어도 운영 화면·큐·알림이 없으면 업무가 끊긴다.
2. **워크벤치 우선.** 목록만 늘리지 말고 Inbox·User 360처럼 “관련 맥락 + 조치”를 한 화면에 모은다. Phase 1–1.5 셸·위계 완료. Phase 2a: Task-first `type=all` 통합 Queue·탭 카운트(2026-11-26).
3. **대시보드는 집계 + 처리 큐.** 장식용 차트보다 “오늘 숫자”와 “지금 처리할 건”이 우선이다.
4. **실시간은 단계적.** P0는 KPI/큐 + 짧은 폴링. WS/SSE는 P2.
5. **샘플/추정 UI 금지.** `deriveBankStatus(user.status)` 같은 추정은 실데이터로 대체하고, 미연동은 `DataNotice`만.

---

## 2. 현행 스냅샷 (코드 기준 2026-11-25)

### 2.1 있는 것

| 영역 | Admin | API |
|---|---|---|
| 사용자 360 | 탭(개요·Coin·주문·계좌·분쟁·보안·업체·감사) | `/admin/users`, ops-snapshot |
| 가입 승인 | `/users/approvals` | `/admin/registration-reviews` |
| 헤더 KPI | 진행 거래·분쟁·미배정·가입대기·충전대기 (30s 폴링) | `GET /admin/ops-summary` |
| 업체 360 | KPI(수수료·오늘/누적/미정산·CHARGE/REDEEM)·지갑·담당자·Client·수수료 정책 | `/admin/partners/:id/dashboard` 등 |
| 대사 | `/partners/reconciliations` + 상세 sync/settle/notes | recon API |
| P2P | 거래/주문 목록·상세·매칭 정책 | `/admin/trades`, orders, matching-policies |
| 실시간 | **분쟁 Inbox만** Socket | `/disputes` namespace |
| 알림 벨 | 목록·읽음 (폴링) · deep-link는 **가입 승인만** | `/admin/notifications` |

인덱스(`/`)는 `/users`로 redirect — **운영 홈 대시보드 없음**.  
네비: **업체 운영**(업체·대사) / **기준정보**(은행) / **운영 (샘플)** — AD-IA·AD-12-B.

### 2.2 대표 갭 (한 줄)

| 갭 | 한 줄 |
|---|---|
| 계좌 변경 | Admin 큐·상세·KPI **완료(AD-1)** · 알림 이벤트는 **AD-8** |
| 계좌 가시성 | ops-snapshot 분리 **완료(AD-1)** · 사용자 목록 실필드 **AD-LIST(스프린트1)** |
| 업체 Exchange | 포털 `listExchanges` 패턴만 · Admin 목록 탭 **없음** |
| 수수료 정산 | KPI `accruedFeeAmount`만 · Accrual 목록/SETTLED UI **없음** |
| 사용자–업체 링크 | Admin 양측 GET·UI **완료(AD-4)** · 생성/해제 Admin UI는 후속 |
| 매칭 대시보드 | 헤더 `ongoingTrades` 건수만 · 오늘 건수·금액·라이브 보드 **없음** |
| 업체 실시간 알림 | 벨 라우팅이 USER(가입)만 · RECON/Job/계좌 이벤트 **없음** |

---

## 3. 목표 IA (워크벤치)

```text
/                          운영 홈 대시보드 (신규)
├─ 오늘 매칭·거래 금액 KPI
├─ 처리 큐 카드 (가입·계좌·충전·분쟁·대사·Job)
└─ (P2) 라이브 진행 보드 요약

/users/:id                 사용자 워크벤치 (강화)
├─ 계좌·심사: ACTIVE + PENDING 비교 → 승인/거절
└─ 업체 연결: 실데이터 테이블

/users/bank-changes        계좌 변경 대기 큐 (신규)  ※ 또는 approvals 탭

/partners/:id              업체 360 (강화)
├─ 기존 KPI·지갑·멤버·Client·fees
├─ exchanges 탭 (신규)
├─ accruals 탭 또는 fees 하위 (신규)
├─ 진행 Hold/Job / 대사 임베드
└─ 자산·게이트 표시

/partners/ops              전역 업체 현황 (신규, P1)
/matching-live             라이브 매칭 보드 (신규, P2)  ※ 홈 임베드 가능
```

---

## 4. 백로그 ID (AD-*)

상태: `[ ]` 미착수 · `[~]` 부분 · `[x]` 완료

### 4.1 P0 — 지금 막히는 운영

#### AD-1 계좌 변경 Admin 완결

| | |
|---|---|
| **상태** | `[x]` |
| **문제** | 사용자 `POST /me/bank-accounts` 후 관리자가 Admin에서 승인할 UI·큐가 없음. |
| **이미 있는 API** | `POST /admin/users/:userId/bank-accounts/:bankAccountId/approve` · `…/reject` |
| **구현 API** | `GET /admin/users/bank-account-reviews` · ops-snapshot `activeBankAccount`/`pendingBankAccount` · `ops-summary.pendingBankAccountChanges` |
| **Admin 화면** | `/users/bank-changes` 큐 · 사용자 상세 `accountReview` ACTIVE vs PENDING · `BankAccountChangeDrawer` |
| **헤더** | `pendingBankAccountChanges` → HeaderMetrics → `/users/bank-changes` |
| **알림** | **AD-8**로 이관 (`BANK_ACCOUNT_CHANGE_REQUESTED` deep-link) |
| **완료 기준** | PENDING이 큐·상세·KPI에서 보이고, 승인/거절이 Admin에서 처리됨 (알림 제외) |
| **비고** | AC-2 사용자 FE 완료 · Admin 화면/큐는 AD-1 · 알림은 AD-8. |

**화면 와이어 (accountReview)**

```text
[계좌·심사]
  현재 ACTIVE: 국민 · ****1234
  변경 신청 PENDING: 신한 · ****5678 · 신청 시각
  [승인] [거절]  → ReasonField + ConfirmDialog(danger 아님 / 거절은 danger)
  이력: 이전 RETIRED 행 목록
```

---

#### AD-2 ops-summary · HeaderMetrics 확장

| | |
|---|---|
| **상태** | `[x]` (2026-11-26) |
| **현재 필드** | `ongoingTrades`, `openDisputes`, `unassignedDisputes`, `pendingRegistrations`, `pendingCoinPurchases`, `pendingBankAccountChanges`, `reconQueueCount`, `timedOutTrades` |
| **추가 필드** | ~~pendingBankAccountChanges~~ · ~~reconQueueCount~~ · ~~timedOutTrades~~ · (가능하면) `partnerJobsAbnormal` 잔여 |
| **Admin** | `HeaderMetrics` 링크: 계좌→bank-changes, 대사→reconciliations, 입금초과→trades?tab=TIMEOUT |
| **완료 기준** | 숫자 클릭 시 해당 큐로 이동 · 30s 폴링 유지 |

---

#### AD-3 업체 Exchange 목록 탭

| | |
|---|---|
| **상태** | `[x]` (2026-11-26) |
| **문제** | 업체 상세에 전환 원장이 없어 대사·실패 조사 시 recon URL을 알아야 함. |
| **이미 있는 로직** | `PartnerPortalService.listExchanges` (포털) |
| **필요 API** | `GET /admin/partners/:partnerId/exchanges` (query: type, status, from, to, page) — 포털 DTO 재사용 |
| **Admin** | PartnerDetail `exchanges` 탭 · RECON/LOCKED 행 → recon 링크 |
| **완료 기준** | 상태·금액·일시 필터 목록 + ASSET_LOCKED/RECON 건에서 조치 링크 |

---

#### AD-4 사용자–업체 연결 실연동

| | |
|---|---|
| **상태** | `[x]` |
| **구현 API** | `GET /admin/users/:userId/partner-links` · `GET /admin/partners/:partnerId/user-links` (ACTIVE+UNLINKED, mask) |
| **Admin** | `UserPartnersTab` DataTable · Partner summary `PartnerLinkedUsersWidget` |
| **완료 기준** | 연결 1건이 사용자·업체 양측에서 동일하게 보임 (생성/해제 UI는 제외) |

---

### 4.2 P1 — 대시보드 · 한눈에 보기

#### AD-5 운영 홈 대시보드

| | |
|---|---|
| **상태** | `[x]` **대체 완료** (2026-12-10 확인) — 한 페이지 홈 대신 역할별 홈 + 회원 대시보드 + Workbench로 나눠 채워졌다 |
| **경로** | `/` → 리더·SYS_ADMIN은 `/dashboard/partners`, 그 외는 `/workbench` (`homePath`) · 숫자는 `/dashboard/members`(기본 기간 `DAY`) |
| **필요 API** | ~~`GET /admin/ops-dashboard`~~ 만들지 않음 → `admin/dashboards/members/{summary,live,top,…}` · `admin/ops-summary` |
| **완료 기준** | 로그인 직후 홈에서 숫자·큐만으로 우선 업무를 고를 수 있음 |

| 원래 구성 | 지금 어디서 보나 | 판정 |
|---|---|---|
| (1) 오늘/7일 매칭·완료 금액 KPI | 회원 대시보드 KPI(`summary` · 일/주 · 이전 기간 비교) | ✅ |
| (2) AD-2 처리 큐 카드 | Workbench 통합 큐 · Header 위험 지표(미배정 분쟁 · 결과 확인 대기) | ✅ |
| (3) 진행 거래 TOP N | 회원 대시보드 실시간(`live`: 단계별 진행 건수 · 입금 시간 초과 · 분쟁 · 30분 넘은 전송 → 거래 상세 링크) · 거래 목록 | ✅ 건수·막힌 건 중심. 「최근 진행 10건 목록」 자체는 없음(필요 시 거래 목록 필터로 충분) |
| (4) 업체 오늘 전환·미정산 요약 | 업체 대시보드 KPI(`summary`, `partnerId` 없이 전체) · 미정산(`receivables`) | ✅ (리더·SYS_ADMIN) |

**권한 확인 (2026-12-10 정정):** 업체 대시보드는 화면(`canViewPartnerDashboard`)과 API 모두 리더·SYS_ADMIN만 허용한다. API는 컨트롤러 `@Roles(ADMIN, SYS_ADMIN)`에 더해 엔드포인트마다 `assertIsLeaderOrSysAdmin`으로 막는다. 처음 확인 때 `@Roles`만 보고 「일반 ADMIN에게 열려 있다」고 적었던 것은 잘못이었다 — 불일치 없음.

---

#### AD-6 전역 업체 현황

| | |
|---|---|
| **상태** | `[x]` **대체 완료** (2026-12-10 확인) — 업체 대시보드(`/dashboard/partners`)가 채움. **Job 이상만 AD-8로 이관** |
| **경로** | `/dashboard/partners` |
| **필요 API** | ~~`GET /admin/partners/ops-metrics`~~ 만들지 않음 → `admin/dashboards/partners/{summary,receivables,ranking,integrity}` |
| **완료 기준** | 단건 상세에 들어가지 않고도 이상 업체를 고를 수 있음 |

| 원래 지표 | 지금 어디서 보나 | 판정 |
|---|---|---|
| 오늘 CHARGE/REDEEM 합 | 업체 KPI `exchanges.CHARGE/REDEEM.completedAmount` (기간 `DAY`) | ✅ |
| 미정산 TOP | 미정산 섹션(업체별 적립액 · 가장 오래된 적립 시각 · 정산 주기) | ✅ |
| 대사 대기 | 순위표 `reconciliationRequired`(업체별 건수·금액) · 실패 건수 · Header 「결과 확인 대기」 | ✅ |
| Job 이상 | 없음 — 지급 job `FAILED`·`MANUAL_REVIEW`·`PAUSED`, `JOB_TYPE_MISMATCH` 집계·알림 | ❌ → **AD-8**로 이관 |

---

#### AD-7 Fee Accrual 목록 · 정산

| | |
|---|---|
| **상태** | `[x]` — A 목록(2026-12-10) · **B 정산(2026-12-11)** 완료. 업체 포털 정산 화면·체인/은행 API 연동은 후속 |
| **A 목록 (완료)** | API `GET /admin/partners/:partnerId/fee-accruals` — 포털 `listFeeAccruals`를 그대로 쓴다(같은 조건 `exchangeType`·`status`·`from` 이상/`to` 미만 `accruedAt`·`page`/`size`, 최신순). 업체 상세 **「수수료 내역」(`?tab=accruals`) 탭**: 발생일·유형·상태(미정산/정산 완료/무효) 필터, 발생·전환 번호(→ 거래 결과 확인 상세)·유형·원금·요율(+고정)·수수료·상태·정산 시각. 읽기 전용 안내 표시 |
| **A 진입점** | KPI 「미정산 수수료」→ `?tab=accruals&status=ACCRUED` · 「오늘·누적 수수료」→ `?tab=accruals` · 요율 KPI는 그대로 수수료(정책) 탭 · 대시보드 감시 `CALC_MISMATCH`(발생 행 계산 불일치) → 수수료 내역 탭 |
| **B 정산 (완료)** | 계약 `brit-api/docs/p0/p0-partner-admin-onboarding.md` §3.1. 업체 정산 정책(주기 매일 기본·매주·매달·N일·수동, 기준 시간, 입금 기한)이 수수료 정책의 정산 필드를 대체(이관 후 컬럼 제거, 값이 갈린 업체는 「확인 필요」). 기간마다 정산서 자동 생성(당기/이월 분리, 중복 방지) · 수동 생성. 입금(USDT·계좌이체, 수단별 필드·증빙 다중 첨부)은 정산서와 별도로 등록하고 배분해 부분·일괄 입금, 초과분은 미배분. 다 채우면 정산 완료 → 수수료 SETTLED |
| **B 화면** | 업체 상세 **「정산」(`?tab=settlement`) 탭**: 정산 정책 카드+변경 Drawer · 정산서 목록(당기/이월·입금·남은 금액·기한 지남)+「정산서 만들기」 · 입금 목록+「입금 등록」 Drawer(배분 대상 다중 선택) · 입금 상세 Drawer(증빙·배분·이력). **정산서 상세** `/partners/:partnerId/settlements/:statementId`(항목·배분·이력). 수수료 내역 탭에 정산서 번호 열 |
| **B 보강 (2026-12-11)** | 스케줄러가 멈췄던 기간은 이월 대신 기간마다 순서대로 복구 · 정산 적용 전 미정산분은 「최초 정산」 한 장 · 늦게 발행한 정산서는 기한을 미루고(목록 「미뤄짐」, 상세에 원래 기한) · 같은 `Idempotency-Key`에 다른 입금 내용은 409 `IDEMPOTENCY_KEY_CONFLICT` |
| **B 보강 2 (2026-12-11)** | 은행 거래번호 전역 중복 방지 · 반환 건별 기록(입금 상세 「반환 기록」) · 증빙 비공개(인증 다운로드로 새 탭 열기) · 번호 충돌 재시도 · 증빙 첨부 잠금·고아 파일 정리 · 스케줄러는 정산할 수수료가 있는 업체만 · `useOpenSettlementStatements` 훅 · `formatWon`·`formatCount` → `shared/lib/utils` · 업로드도 `httpRequest`(FormData·60초) |
| **B 보강 3 (2026-12-11)** | 증빙 열기는 jpeg·png·webp·pdf만 그 형식으로 다시 감싸 연다(서버 Content-Type 불신) · 증빙 열람은 감사 로그 「정산 입금 증빙 열람」 · 감사 로그에 정산 작업 라벨 추가 · 은행 거래번호는 공백·대소문자 무시(서버 정규화) · mock 멱등 비교를 서버 `request_hash`처럼 정규화 |
| **B 권한** | 정산서 무효 · 배분 취소 · 입금 확인 취소 · 반환 기록 = **SYS_ADMIN**(사유 필수, Drawer + danger 확인). 지우지 않고 상태·이력으로 남긴다 |
| **B 대시보드** | 「받을 돈」 = 정산서 전 · 이번 정산금 · 기존 미납 · 전체 미납(+기한 지남). 감시 `SETTLEMENT_POLICY_REVIEW` → 정산 탭 |
| **완료 기준** | ~~미정산 건을 목록으로 보고 정책/Exchange로 추적 가능~~(A) · ~~정산 처리 기록~~(B) |

---

#### AD-8 알림 이벤트 · deep-link 확장

| | |
|---|---|
| **상태** | `[x]` (2026-12-10) — 계좌·대사(2026-11-26)에 이어 **지급 작업 이상** 알림·업체 대시보드 지표 완료 |
| **현재** | `resolveNotificationPath`: eventType + actionPath 매핑 · 미지원 시 toast |
| **추가 이벤트 (Admin 수신)** | ~~`BANK_ACCOUNT_CHANGE_REQUESTED`~~ · ~~`PARTNER_RECON_REQUIRED`~~ · ~~`PARTNER_EXCHANGE_JOB_ABNORMAL`~~ |
| **지급 작업 이상 알림** | 워커가 보낸다. ① 작업·거래 종류 불일치로 job `FAILED`(`JOB_TYPE_MISMATCH`) ② 직전 시도도 예외였는데 3번째 이상 시도에서 또 예외(`WORKER_EXCEPTION` — 이 경로는 대사 전환을 타지 않아 알림이 없으면 조용히 반복된다). 사건 키가 (유형, 거래)라 한 거래는 한 번만 알린다. 본문은 사유별 문구 · `payload { partnerId, jobId, reason }` · 이동은 거래 결과 확인 상세 |
| **업체 대시보드 「지급 작업 이상」 (AD-6에서 이관)** | `GET /admin/dashboards/partners/jobs`(P9, 지금 기준) — 끝나지 않은 거래의 job만 업체별로 멈춤(`FAILED`) · 업체 결과 확인 대기(`MANUAL_REVIEW`) · 오류 반복(최근 시도가 `WORKER_EXCEPTION`이고 3회 이상) · 긴급 중단 보류(`PAUSED`) 건수 + 오래된 순 최대 20건. 화면 ⑨ 섹션, 행을 누르면 손댈 작업 중 가장 오래된 거래 결과 확인 상세로 |
| **deep-link** | 사용자 계좌 탭 · recon 상세 · partner exchanges |
| **완료 기준** | 벨 클릭 시 해당 워크벤치로 이동 (실시간 push는 AD-11) |

---

### 4.3 P2 — 실시간 · 심화

#### AD-9 라이브 매칭·거래 보드

| | |
|---|---|
| **상태** | `[ ]` |
| **단기** | 회원 대시보드 `live` 섹션 짧은 폴링 (ops-dashboard는 만들지 않음 · AD-5) |
| **중기** | Admin WS/SSE: `trade.updated`, `matching.*` |
| **화면** | 홈 임베드 또는 `/matching-live` — 상태 칩·금액·당사자 마스킹·Trade 상세 링크 |

---

#### AD-10 업체 자산·게이트 운영 UI

| | |
|---|---|
| **상태** | `[ ]` |
| **API** | `POST /admin/partners/:id/assets` 이미 있음 · 게이트는 env/Client environment |
| **Admin** | 자산 CRUD 위젯 · Client Sandbox/Production · Charge/Redeem 플래그·Outbound pause 표시(읽기 우선) |

---

#### AD-11 Admin 공통 realtime

| | |
|---|---|
| **상태** | `[ ]` |
| **범위** | 분쟁 외 거래·매칭·업체 Job·알림 unread |
| **비고** | 분쟁 `disputeSocket` 패턴 재사용 · NT-4(SSE Redis)와 조율 |

---

#### AD-12 Macros / Tags / Roles

| | |
|---|---|
| **상태** | `[~]` UI는 mock · **샘플 명시 완료** (네비 `운영 (샘플)` · 페이지 DataNotice) |
| **선택** | 실 API 연동은 후순위 · 숨기지 않고 샘플로 정직 표시 |
| **우선** | P0–P1 워크벤치보다 낮음 |

---

#### AD-CS 일반 CS Conversation (Inquiry)

| | |
|---|---|
| **상태** | `[x]` Admin UI (2026-12) · ops-summary 카운트·소켓 후속 |
| **문제** | 소비자 가이드 이후 사람 상담이 시트/외부 URL뿐. Admin에 일반 문의 모델·큐 없음 (S30). |
| **제품 정책** | 티켓 없음. 채팅 큐. 분쟁 테이블에 문의 삽입 금지. SoT: [`brit-front/docs/domains/support.md`](../../brit-front/docs/domains/support.md) §9–§15 · Phase 2 [`ops-phase2-ux-design.md`](./ops-phase2-ux-design.md) §9·Phase 4 |
| **선행** | **API-CS** REST 완료(2026-12, `brit-api` support 모듈). migration/sync로 테이블 필요 |
| **Admin 화면** | `/workbench?type=inquiry` — Queue · Conversation(Inquiry) · Inspector(User±Trade·가이드 메타) |
| **액션** | 배정 · 인계 · 보류 · 문의 종료 · escalate(Dispute/Review/Investigation/Recovery 링크) |
| **금지 CTA** | 판결 · 강제완료 · settle · 심사 승인/거절 (해당 Workspace로 핸드오프) |
| **KPI** | `ops-summary.openInquiries` / `unassignedInquiries` (후속) |
| **실시간** | 분쟁 소켓과 네임스페이스 분리. 1차 폴링 허용 |
| **완료 기준** | S30: 단순문의 답변·종결. CS-S1–S8(support.md §15). 분쟁 플로우 회귀 없음 |
| **후속** | 소비자 **FE-CS-3**. 검증 후 공통 `ops_cases` (선택) |

**와이어 (요지)**

```text
/workbench?type=inquiry&id={conversationId}
┌ Queue ────────┬ Main (Inquiry Chat) ─────┬ Inspector ────────┐
│ topic·대기·담당 │ timeline · internal note │ User · Trade?     │
│ 미배정 필터     │ [배정][인계][보류][종료]   │ topic / leafId    │
│               │ [escalate…]              │ 최근 문의         │
└───────────────┴──────────────────────────┴───────────────────┘
```

---

### 4.4 검토 후속 (AD-R*, 2026-12-06)

근거: [`ops-review-2026-12-06.md`](./ops-review-2026-12-06.md)

| ID | 내용 | 상태 |
|---|---|---|
| AD-R1 | Coin 지급 `Idempotency-Key`를 Drawer 1회 의도에 고정 (재시도 중복 지급 방지) | `[x]` |
| AD-R2 | 분쟁 RESUME 안내 정정 · 입금 선언 있으면 경고 | `[x]` |
| AD-R3 | 충전 입금 대조 필드 · PENDING 취소 · 생성자≠완료자 (API) | `[ ]` |
| AD-R4 | 워크벤치 큐 오래된 순 · 자동 갱신 · 분쟁 소켓 | `[x]` (서버 정렬은 유지, FE 재정렬) |
| AD-R5 | 상담 이관 시스템 메시지 한국어 · 거래 기반 분쟁 열기 · 보류 해제 | `[ ]` |
| AD-R6 | Coin 차감 UI · 금액 임계 리더 승인 | `[ ]` |
| AD-R7 | 계좌 변경 예금주·실명 일치 표시 · enum 노출 제거 | `[ ]` |
| AD-R8 | 장기 미매칭·`COIN_TRANSFERRING` 정체 큐 · 주문 취소 정책 | `[ ]` |
| AD-R9 | 판정형 TaskPanel 전환 (계좌 → 입금 초과 → 충전 → 대사) · 로그인 진입 `/workbench` · '급한 일' 탭 | `[x]` (2026-12-07, 충전 대조·취소는 R-3 대기) |
| AD-R11 | 사용자 360 계좌 탭·거래 상세 확정 버튼 → 조회 전용 + 워크벤치 링크 | `[x]` (2026-12-08) — 계좌 변경 승인·반려 → [워크벤치에서 심사], 거래 상세 예외 조치 메뉴 → [분쟁으로 넘기기]만 남기고 [워크벤치에서 처리] |
| AD-R12 | 조회 화면 덜어내기·표 기본기 (설명·안내·페이지 요약 카드 제거, 숫자 오른쪽 정렬, 행 44px, 이동 경로 1개) | `[x]` (2026-12-07) |
| AD-R13 | 조회 조건 틀(기간 우선) · 합계 표(서버 집계) · 엑셀 다운로드 | 부분 — 기간 조건 `DateRangeFilter` 거래·주문 `[x]` (2026-12-08). 남음: 충전 기간(API `createdFrom/To` 없음) · 합계 표·엑셀 → 회원·업체 대시보드 데이터 정의를 먼저 정한다 ([설계](./admin-home-dashboard-design.md), 결정 D-1~D-18 중 남은 항목 대기, 수수료 정책 계약·프로모션 구분 선행) |
| AD-R14 | 목록 기본기(URL 필터·디바운스·오류 상태) + 목록 + 사이드 패널 ([설계](./list-side-panel-design.md)) | 부분 — 목록 기본기 `[x]` · 패널 틀 + 가입 승인 + 사용자 `[x]` (2026-12-07) · 업체 결과 확인 · 업체 · 관리자 · 은행 · 거래 · 주문 · 충전 `[x]` (2026-12-08). 표 마감 B-7~B-10 `[x]` (2026-12-08). 남음: B-6 모달 Drawer(생성·필터 용도로 유지 결정) |
| AD-R10 | 디자인 토큰 3단 재정의 · TaskPanel/ActionBar/CompareList/SegmentedControl/Amount · 큐 행 금액·SLA | `[x]` (2026-12-07) |

---

## 5. API 스펙 초안

> 경로·필드는 구현 시 Swagger/DTO로 확정. 여기 표는 계약 의도.

### 5.1 `GET /admin/ops-dashboard`

> **만들지 않음 (2026-12-10).** AD-5는 회원 대시보드 API(`admin/dashboards/members/*`)와 `ops-summary`로 대체했다. 아래는 당시 초안 기록이다.

운영 홈용. `ops-summary`를 확장하거나 별도 엔드포인트.

```ts
type AdminOpsDashboard = {
  updatedAt: string
  // 기존 ops-summary
  ongoingTrades: number
  openDisputes: number
  unassignedDisputes: number
  pendingRegistrations: number
  pendingCoinPurchases: number
  pendingBankAccountChanges: number
  reconQueueCount: number
  // 집계 (KST 일자 권장)
  today: {
    matchingCompletedCount: number  // 또는 trade COMPLETED 수
    tradeCompletedAmount: string    // paymentAmount 합
    tradeCancelledCount: number
    tradeDisputedCount: number
    partnerChargeAmount: string
    partnerRedeemAmount: string
  }
  last7Days: {
    tradeCompletedCount: number
    tradeCompletedAmount: string
  }
  openOrders: {
    buyCount: number
    sellCount: number
    sellCoinTotal: string
  }
  recentOngoingTrades: Array<{
    id: string
    status: string
    paymentAmount: string
    updatedAt: string
  }> // take ≤ 10
}
```

### 5.2 `GET /admin/bank-account-reviews`

```ts
// query: status=PENDING_APPROVAL|…, page, size
type BankAccountReviewListItem = {
  userId: string
  loginId: string
  nickname: string | null
  bankAccountId: string
  bankCode: string
  bankName: string
  accountNumberMasked: string
  holderName: string
  replacesBankAccountId: string | null
  requestedAt: string
}
```

기존 approve/reject URL 유지.

### 5.3 ops-snapshot 보강

```ts
// 추가/분리
activeBankAccount: { id, bankCode, bankName, accountNumberMasked, status } | null
pendingBankAccount: { id, bankCode, bankName, accountNumberMasked, status, requestedAt, replacesBankAccountId } | null
```

`findLatestBankAccount`의 ACTIVE 우선만으로는 PENDING을 가린다 → **명시 필드로 교체**.

### 5.4 `GET /admin/partners/:partnerId/exchanges`

포털 `listExchanges`와 동일 쿼리·DTO. Admin 가드만.

### 5.5 `GET /admin/users/:userId/partner-links`

```ts
type AdminUserPartnerLink = {
  linkId: string
  partnerId: string
  partnerCode: string
  partnerName: string
  partnerUserKeyMasked: string
  status: 'ACTIVE' | 'UNLINKED'
  linkedAt: string
  unlinkedAt: string | null
}
```

### 5.6 `GET /admin/partners/ops-metrics` (AD-6)

> **만들지 않음 (2026-12-10).** AD-6은 업체 대시보드 API(`admin/dashboards/partners/*`)로 대체했다. Job 이상은 AD-8. 아래는 당시 초안 기록이다.

```ts
type PartnerOpsMetrics = {
  updatedAt: string
  todayChargeAmount: string
  todayRedeemAmount: string
  totalAccruedFeeAmount: string
  reconQueueCount: number
  topAccrued: Array<{ partnerId: string; code: string; name: string; accruedFeeAmount: string }>
  topTodayVolume: Array<{ partnerId: string; code: string; chargeAmount: string; redeemAmount: string }>
}
```

### 5.7 알림 이벤트 (AD-8)

| eventType | 수신 | reference | Admin path |
|---|---|---|---|
| `BANK_ACCOUNT_CHANGE_REQUESTED` | ADMIN | USER / bankAccountId | `/users/:userId?tab=accountReview` |
| `PARTNER_RECON_REQUIRED` | ADMIN | PARTNER_EXCHANGE | `/partners/:pid/exchanges/:eid/recon` |
| `PARTNER_EXCHANGE_JOB_ABNORMAL` | ADMIN | PARTNER_EXCHANGE (거래당 1건) | `/partners/:pid/exchanges/:eid/recon` |

기존 `USER_REGISTRATION_REQUESTED` 경로는 유지.

### 5.8 일반 CS (API-CS · AD-CS)

계약 의도 전문: [`support.md`](../../brit-front/docs/domains/support.md) §10.

| Method | Path | 비고 |
|---|---|---|
| `GET` | `/admin/support/conversations` | Queue 필터 |
| `GET/POST` | `/admin/support/conversations/:id/messages` | `isInternal` |
| `POST` | `…/assign` · `…/takeover` · `…/hold` · `…/close` · `…/escalate` | 분쟁 패턴 축소 |
| `POST/GET` | `/support/conversations` (+ `…/messages`) | 소비자 |

`trade_disputes`와 테이블·소켓 공유 금지.

---

## 6. 화면별 수용 기준 (요약)

| 화면 | Must |
|---|---|
| 계좌 변경 큐 | PENDING만 · 사용자/마스킹 계좌 · 상세 이동 |
| 사용자 accountReview | ACTIVE≠PENDING 동시 표시 · 승인/거절 · 추정 status 제거 |
| 업체 exchanges | 필터·페이지 · RECON/LOCKED 배지 · 조치 링크 |
| 운영 홈 | 오늘 KPI + 큐 카드 + 진행 N건 · 빈/오류 상태 |
| 알림 벨 | 타입별 path · 미지원 타입은 목록만(이동 no-op 금지 시 토스트) |

위험 조치(정지·거절·settle)는 기존 admin-ui 규칙: Drawer + reason + ConfirmDialog.

---

## 7. 의존 · 순서

```text
AD-1 계좌 변경 ──┬── AD-2 KPI
                 └── AD-8 알림(계좌)
AD-3 Exchange 목록 ── AD-7 Accrual · ~~AD-6 전역 업체~~(대시보드로 대체)
AD-4 연결 실연동
~~AD-5 홈 대시보드~~ (회원·업체 대시보드 + Workbench로 대체)
AD-9/11 실시간 (대시보드 live 안정 후)
API-CS ── AD-CS (Inquiry Workbench) ── FE-CS-3 (소비자)
```

**TQ-2/TQ-3**(settle·게이트)과 병행 가능. Admin 워크벤치는 품질 TQ와 별 트랙이나, Production ON 전 AD-3·대사 UI는 운영 리스크를 낮춘다.  
**AD-CS**는 분쟁 Conversation 셸 이후·Phase 4. TQ와 병행 가능하나 분쟁 큐를 오염시키지 않도록 데이터 분리 유지.

---

## 8. 비범위

- 사용자앱 TradeSettings 계좌 심사 배지(AC-2 후속)
- 파트너 포털 UX 개편
- CI에 Admin E2E 필수화
- Hold 실패 Intent CREATED 복귀(제품 이슈, TQ-1 잔여)

---

## 9. 변경 이력

| 날짜 | 내용 |
|---|---|
| 2026-11-25 | v1.0 초안 — API vs Admin 갭 · AD-1…12 · API/화면 스펙 |
| 2026-12-03 | AD-CS Inquiry Conversation · §5.8 support API 요지 · support.md §9–§15 정합 |
| 2026-12-03 | AD-CS `[x]` — Workbench `type=inquiry` UI (배정·채팅·이관·Inspector) |
| 2026-12-08 | AD-R13 — 회원·업체 대시보드 설계 초안(데이터 정의 → API → UI/UX, 결정 D-1~D-12), 합계 표·엑셀의 선행 문서 |
| 2026-12-08 | AD-R11 `[x]` 확정은 워크벤치 한 곳 · 매칭 정책 목록 패널 · AD-R13 기간 조건(거래·주문) |
| 2026-12-08 | AD-R14 표 마감 — 머리줄 고정·페이지 번호·체크박스/날짜 입력·로딩 자리(`TableSkeleton`) |
| 2026-12-08 | AD-R14 거래·주문·충전 목록 패널 — 보기 중심, 입금 초과·분쟁·지급은 워크벤치로 연결 |
| 2026-12-08 | AD-R14 업체·관리자·은행 목록 패널 — 관리 작업은 360과 같은 Drawer |
| 2026-12-08 | AD-R14 업체 결과 확인(구 '대사') 넓은 패널 · 다시 조회/확정 확인 창(상세 포함) · 화면 용어 '대사' → '결과 확인' |
| 2026-12-07 | AD-R14 사용자 목록 사이드 패널 — 정지·Coin 보정·충전 요청을 패널 작업 단계로 (360 Drawer와 폼 공유) |
| 2026-12-07 | AD-R14 사이드 패널 틀(`ListDetailLayout`·`SidePanel`·표 선택/키보드) · 가입 승인 적용 |
| 2026-12-07 | AD-R14 목록 기본기 완료 — URL 목록 상태·검색 디바운스 300ms·오류 상태·확인 창 키보드 |
| 2026-12-07 | AD-R14 추가 — 미비 동작 검토·사이드 패널 설계, Select 화살표 수정 |
| 2026-12-07 | AD-R12 `[x]` 조회 화면 정비 · AD-R13 추가 (ops-review §8) |
| 2026-12-07 | AD-R9 `[x]` — TaskPanel 4종(계좌·입금 초과·충전·대사), '급한 일' 탭, 로그인 진입 · AD-R11 추가 |
| 2026-12-07 | AD-R9·R10 — 워크벤치 적합성 검토·토큰 정비 |
| 2026-12-06 | §4.4 AD-R* — 처리 검토 후속 (R1·R2·R4 완료) |
| 2026-11-26 | 상단 링크 — 운영 감사·Phase 2 UX 설계 문서 고정 |
