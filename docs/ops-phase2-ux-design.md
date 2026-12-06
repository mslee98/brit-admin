# Brit Admin Phase 2 — 통합 운영 업무 환경 · UI/UX 상세 설계

> **문서 상태:** Draft v1.0 · 2026-11-26  
> **선행 감사:** [`ops-audit-2026-11-26.md`](./ops-audit-2026-11-26.md)  
> **관련 백로그:** [`ops-workbench-backlog.md`](./ops-workbench-backlog.md) (AD-*)  
> **UI 규칙:** [`src/design-system/README.md`](../src/design-system/README.md) · `.cursor/rules/admin-ui.mdc`  
> **범위:** 설계·검증. 이 문서만으로 소스/DB를 임의 확정·구현하지 않는다.

---

## 1. 설계 결론

Brit Admin Phase 2의 핵심은 새 CRUD 페이지를 늘리는 것이 아니라,

**Operations Center(발견) → Workbench(해결) → Explorer(탐색·정책)**  
세 층을 나누고, **Inbox의 3열 패턴(Queue / Main / Inspector)** 을 업무 유형별로 재사용하는 것이다.

| 결정 | 내용 |
|---|---|
| Case 테이블 | **지금 확정하지 않음.** Phase 0–2는 도메인 상태 기반 **가상 Queue**. Phase 4에서 필요성 재검증 |
| 일반 CS | 분쟁에 억지로 넣지 않음. **동일 UI 셸 + 다른 Workspace 모드** |
| 360 페이지 | **유지.** Workbench Context의 “깊은 탐색” 목적지로 사용 |
| 멀티태스킹 | 브라우저 탭 남용 금지. **내 담당 + 최근 업무 스택(최대 5) + 보류** |
| Context 탐색 | 얕음=A Inspector, 중간=B Drawer, 깊음=C 독립페이지+복귀 |

**실무자 한 문장:** 아침에 Center에서 일을 고르고, Workbench에서 조사하고 조치하며, 필요할 때만 Explorer 360으로 깊이 들어갔다가 return으로 돌아온다.

---

## 2. 관리자 하루 업무 시뮬레이션

가정: 일반 ADMIN(비리더) 1명 + 리더 1명.

| 상황 | 관리자 행동 | 확인 정보 | 판단 | 현재 막힘(감사) |
|---|---|---|---|---|
| 출근 | 오늘 우선순위 | 미처리·긴급 | 선정 | 운영 홈 없음 |
| 전날 재개 | 어제 분쟁 재오픈 | 담당·메모·증빙 | 대기 vs 재촉 | 최근/보류 약 |
| 가입 심사 | approvals | 신원·계좌 | 승인/반려 | FULL, 홈 미연결 |
| 계좌 변경 | bank-changes | ACTIVE vs PENDING | 승인/거절 | 알림 deep-link 약 |
| 거래 전화 | 거래번호 검색 | 상태·입금·잠금 | 안내 vs 분쟁 | 통합검색 없음 |
| 분쟁+증빙 | Inbox | 채팅·증빙·거래 | 요청/판결 | Inbox 최강 |
| 일반 문의 | ? | 이용방법 | 답변 | **모델 없음** |
| 업체 연결 오류 | partners / links | link 상태 | unlink | 조회만 |
| REDEEM 장애 | reconciliations | exchange | sync/settle | 발견성·목록 약 |
| Coin 미지급 | user coin + trades | wallet/lot | 조사 vs credit | 문의 진입점 없음 |
| 인계 | takeover | 담당자 | 넘김 | 분쟁만 |
| 동시 업무 | 분쟁 대기 중 심사 | 두 맥락 | 전환 | 스택 약 |
| 긴급 장애 | 심사 중단→RECON | 잠금 | 복구 우선 | 복귀 UX 없음 |
| 권한 부족 | 강제완료 | isLeader | 리더 호출 | 결재 없음 |
| 정산·미수 | partner KPI | accrued | 규모 파악 | Accrual UI 없음 |
| 퇴근 | 미해결 | 내 담당 | 인계·보류 | 통합 일감 없음 |

함의: 하루의 대부분 = **발견 → 짧은 조사 → 조치/소통 → 대기/전환**. Explorer는 보조.

---

## 3. Notification / Event / Task / Case / Entity

```mermaid
flowchart TB
  E[Entity: User Trade Partner Exchange…]
  Ev[Event: 상태변경·원장·API시도]
  N[Notification: 사람에게 알림]
  T[Task: 지금 할 일]
  C[Case: 해결 단위 운영 사건]
  Ev --> N
  Ev --> T
  T --> C
  C --> E
  N -.->|deep-link| T
```

| 개념 | 의미 | 주의 |
|---|---|---|
| Entity | 업무 데이터 | 운영 완료와 무관할 수 있음 |
| Event | 불변 이력 | Queue에 전부 올리지 않음 |
| Notification | 인지 신호 | ≠ 업무 1건 |
| Task | 행동 단위 | UI CTA와 1:1 |
| Case | 해결 단위 | 여러 Task·알림을 묶음 |

**중복 접수 방지**
- 동일 `(domainType, domainId)` 열린 Case가 있으면 신규 대신 기존으로 deep-link
- 알림 클릭 = Case/Task 열기, 알림은 읽음만
- Trade `DISPUTED` ↔ Dispute는 1:1 권장 (분쟁 엔티티가 이미 Case 역할)

**가상 Queue vs Case 테이블**

| 가상 Queue로 충분 | Case 모델 검토 |
|---|---|
| 가입/계좌/충전 PENDING, 분쟁 OPEN, RECON, trade timeouts | 담당·인계·보류·SLA·일반문의·다 Entity 묶기 |

→ Phase 0–3: 가상 Queue + 링크. Case 테이블은 Phase 4 의사결정.

---

## 4. 전체 IA

### 4.1 현재 메뉴 → 신규 위치

| 현재 메뉴 | 실제 책임 | 신규 위치 | 처분 | 이유 |
|---|---|---|---|---|
| `/` → users | — | **Operations Center** | 신설 | 발견 거점 |
| HeaderMetrics | 발견 KPI | Center 상단 + Header 축소 | 유지·이전 | |
| NotificationBell | 알림 | Header | 강화 | deep-link |
| `/inbox` | 분쟁 해결 | **Workbench** Conversation | 확장 | 셸 재사용 |
| `/users/approvals` | 심사 큐 | Workbench Review + Center | 통합(URL 유지) | 북마크 |
| `/users/bank-changes` | 계좌 큐 | 동일 | 통합 | |
| `/users`, `/users/:id` | 탐색·360 | **Explorer** | 유지 | 깊은 조사 |
| `/admins` | 계정·권한 | Explorer / Specialized | 유지 | |
| `/trades`, `/orders` | 탐색·예외 | Explorer + Investigation 진입 | 유지 | |
| `/coin-purchases` | 충전 큐 | Center / Review | 통합 | |
| `/matching-policy` | 정책 | Specialized | 유지 | |
| `/partners`, detail | 360·설정 | Explorer (+ exchanges 탭) | 유지·강화 | |
| `/partners/reconciliations` | 복구 큐 | Workbench Recovery + Center | 통합 | |
| `/banks` | 기준정보 | Specialized | 유지 | |
| `/ops/macros\|tags\|roles` | 샘플 | 설정 하위·격하 | 격하 | 혼동 |
| (없음) 통합검색 | — | Header | 신설 | |
| (없음) 일반 CS | — | Conversation | Phase 4 | |
| (없음) 정산 | — | Specialized | Phase 5 | |

### 4.2 IA 트리

```text
Brit Admin
├─ Operations Center          /ops          ← 기본 홈
│   ├─ 오늘 KPI / 긴급 배너
│   ├─ 처리 큐 카드 (가상 Queue)
│   ├─ 내 담당 · 최근 · 보류
│   └─ 진행 중 하이라이트 (TOP N)
│
├─ Workbench                  /workbench
│   ├─ ?type=dispute|registration|bank|purchase|timeout|recon|inquiry(후속)
│   └─ Queue | Main Workspace | Context Inspector
│
├─ Explorer
│   ├─ 사용자 /users …
│   ├─ 거래·주문 /trades /orders
│   ├─ 업체 /partners … (+ exchanges 탭)
│   └─ 대사 목록 soft-redirect 가능 (구 URL 유지)
│
└─ Specialized
    ├─ 매칭 정책 · 은행 · 관리자
    ├─ 수수료·정산 (후속)
    └─ (샘플) 매크로 등
```

사이드바: **Center / Workbench / Explorer / 설정** 4덩어리. 구 URL은 redirect로 호환.

---

## 5. Workspace 유형

디자인 시스템 템플릿 D(Inbox 3열)를 공통 셸로 사용.

| 유형 | 메인 | Inspector 우선 | Action | 재사용 원천 |
|---|---|---|---|---|
| **Review** | 신청↔기존 비교 + Checklist | User 요약·이력 | 승인/반려 Drawer | `AccountReviewPanel`, `RegistrationReviewDrawer`, `Checklist` |
| **Conversation** | Chat + Evidence + 내부메모 | Trade/User/Partner | 배정·인계·판결·매크로 | **현 Inbox** |
| **Investigation** | 타임라인 + 관계 | Order/Trade/Wallet/Lot | 분쟁전환·예외조치 | TradeDetail + Inspectors + coin |
| **Recovery** | Attempt·요청/응답·잠금 | Exchange/Partner/User | sync/settle/notes/retry | `ReconciliationDetailPage` |
| **Specialized** | 기존 풀폭 페이지 | (선택) Case 칩 | 정책 CTA | 360·정책 유지 |

강제 금지: 심사를 채팅으로, 정산을 Inbox로 넣지 않음.

---

## 6. Workbench 레이아웃

```text
┌─ Global Header: 검색 | 미처리 | 내담당 | 긴급 | 알림 | 계정 ─┐
├─ App nav ───────────────────────────────────────────────────┤
│ ┌ Queue 280~300 ┬ Main (flex) ┬ Inspector 360(xl)/Sheet ─┐ │
│ │ type chips    │ WorkspaceHeader                        │ │
│ │ filters       │ mode body                              │ │
│ │ items+SLA     │ Action footer (상태·권한별)            │ │
│ └───────────────┴────────────────────────────────────────┘ │
```

**Queue:** 담당자가 실제 있는 도메인만 assignee 표시(분쟁). 가입/계좌/RECON에 가짜 “미배정” 금지 → **대기+대기시간**만.

**Workspace Header:** 업무유형 · 도메인상태 · 운영상태 · 담당(있을 때) · 갱신시각 · 관련 Entity 링크.

**운영상태(가상 UI, 도메인과 분리):**  
`QUEUED` / `IN_PROGRESS` / `WAITING_EXTERNAL` / `ON_HOLD` / `DONE`  
예: Trade=`DISPUTED` + Ops=`WAITING_EXTERNAL`(증빙 대기)

현 Inbox 근거: `InboxPage`, `inspectorView.ts` (`context | customer | trade` 스택), `INSPECTOR_COLUMN_WIDTH_PX=360`.

---

## 7. Context Navigation

분쟁 조사 중 구매자 → 원장 → 분쟁 복귀 시 **선택 Case·채팅 draft·Inspector 스택** 유지.

| | A Inspector 내부 | B Drawer | C 독립 페이지 |
|---|---|---|---|
| 깊이 | 1–2홉 | 중간 | 360 전체 |
| 연속성 | 최고 | 높음 | returnUrl |
| 적용 | 요약·최근이벤트 | Lot·Attempt·짧은 폼 | 전체 이력·장시간 |

**규칙**
1. 기본 A. `inspectorView` 스택 일반화.
2. B는 **단일 Drawer**. Drawer 안 Drawer 금지. 내용 교체 + 내부 Back.
3. 탭≥3 또는 Bento 전체 → C + `?return=/workbench?...`.
4. draft/메모: Case 키로 `sessionStorage` (서버 임시저장은 Phase 4).
5. URL 복원: `type`, `id`, Inspector `tab`/`view`. 스크롤·드롭다운은 URL 비포함.

```mermaid
flowchart LR
  Q[Queue 선택] --> W[Main Workspace]
  W --> I[Inspector 요약]
  I -->|더보기| I2[Inspector 스택]
  I -->|중간| D[Drawer 1겹]
  I -->|전체| P[Explorer 360]
  P -->|return| W
  D --> W
  I2 -->|Back| I
```

---

## 8. 멀티태스킹

시나리오: 분쟁 증빙 대기 → 가입 심사 → RECON 긴급 → 복귀.

| 장치 | 동작 |
|---|---|
| 내 담당 | 분쟁 assignee=me (+ 후속 Case) |
| 최근 업무 | 로컬 스택 최대 **5** |
| 보류 | 명시 버튼 → `ON_HOLD` (도메인 상태 불변) |
| 외부 대기 | 증빙 요청 후 `WAITING_EXTERNAL` |
| 긴급 배너 | RECON·미배정분쟁 임계 |
| 전환 | draft 저장 후 전환. 미저장 메모 confirm |
| 브라우저 탭 | 권장 1탭 |
| 동시 관리자 | takeover·409. 조치 전 stale 재조회 |

모든 업무에 탭 UI 금지. 스택은 Header “최근” 드롭다운.

---

## 9. 고객센터 vs 분쟁

| 유형 | Workspace | 도메인 | 종결 |
|---|---|---|---|
| 단순 이용·로그인·가입질문 | Conversation(Inquiry) | `support_conversations` (Phase4 / **AD-CS**) | 답변 ≠ 거래완료 |
| 거래 상태 문의 | Conv → Investigation | Inquiry → Trade | 문의만 종결 가능 |
| 상대 이의 | Conversation(Dispute) | `trade_disputes` | resolve + 원장검증 |
| 업체 연결 | Investigation | link | unlink 정책 |
| CHARGE/REDEEM | Recovery | exchange | sync/settle 후 검증 |
| 자산·원장 | Investigation | coins | 보정은 별도 승인 |

**UI는 하나의 Workbench Conversation 셸**, **데이터는 dispute ≠ inquiry**.  
문의→분쟁 연결 시 스레드 링크, 문의는 `ESCALATED`. 종결 상태 공유 금지.  
분쟁 테이블에 문의 row 삽입 금지.  
**티켓 폼 없음** — inquiry = 채팅 큐. 소비자 IA·API 계약 SoT: [`brit-front/docs/domains/support.md`](../../brit-front/docs/domains/support.md) §9–§15.

### 9.1 Inquiry Workbench (`?type=inquiry`)

| 열 | 내용 |
|---|---|
| Queue | topic 라벨 · leaf 요약 · 대기시간 · 담당 · trade 배지. 필터: topic / 미배정 / 내 담당 / hasTrade |
| Main | Chat + 내부메모. 액션: 배정·인계·보류·문의종료·escalate·관련 Review/Trade 열기. **판결·강제완료·settle 없음** |
| Inspector | User 요약 → `tradeId`면 Trade → 가이드 `topic`/`leafId` → 최근 동종 문의 |

운영상태(`QUEUED`…`DONE`)는 §6과 동일 축. Inquiry `DONE`/`CLOSED`는 **상담 종료**일 뿐 Trade/Dispute를 바꾸지 않는다.

### 9.2 Escalate (핸드오프)

| 상황 | Inquiry 동작 | 다음 Workspace |
|---|---|---|
| 사기·상대 이의 | `escalate` → `escalatedDisputeId` 링크 | Conversation(Dispute) |
| 입금·거래 심층 | Trade 열기 / Investigation | Investigation |
| 계좌·가입 | Review deep-link (채팅에서 승인 금지) | Review |
| CHARGE/REDEEM | Recovery deep-link | Recovery |

### 9.3 데이터 경계 (요지)

- 엔티티: `SupportConversation` + `SupportMessage` (분쟁 메시지 테이블과 분리).  
- 소켓 네임스페이스 분리 (`/support` ≠ `/disputes`).  
- 1차에서 `ops_cases` 필수 아님. 담당·보류는 conversation 필드(+ UI opsStatus)로 시작.  
- 상세 필드·REST·수용 시나리오: support.md §10–§15.

---

## 10. 발견성 · 통합 검색

진입: Center · 알림 · 검색 · 내담당 · 최근 · Explorer “Workbench 열기”.

검색 그룹: 사용자(마스킹) · 거래·주문번호 · 분쟁번호 · 업체코드 · (가능 시) partner external id.

| 결과 클릭 | 규칙 |
|---|---|
| 열린 Case와 관련 Entity | Inspector 로드 (A) |
| 무관·새 조사 | Explorer 또는 조사 세션 |
| 권한 부족 | 마스킹 · Permission Denied |

---

## 11. 상태별 인터랙션 (자산 안전)

```text
의도 → 권한 → 서버 상태 재조회 → OutcomeNotice
→ 실행 → 응답 해석 → Entity·원장 재조회 → UI 갱신 → 안내
```

| UI 상태 | UX |
|---|---|
| Loading / Empty / Error | EmptyState / DataNotice |
| Permission Denied | disable + FieldHint |
| Stale Data | 배너 + 강제 새로고침 |
| Concurrent Update | 조치 중단 |
| Processing | 버튼 lock, 멱등키 유지 |
| Partial Success | “이전 중·재조회” (confirm≠COMPLETED) |
| Unknown Result (timeout) | **실패 단정 금지** → 재조회 |
| Waiting External | 스택 대기 |
| Success | 도메인+검증 완료 후에만 |

분쟁 resolve 후에도 Coin 이전이 안 끝났으면 “완료” 칩 금지.

---

## 12. 컴포넌트 (중복 금지)

기존 DS + Inbox 우선. 후보는 래핑/조합.

| 후보 | 책임 | 기존 대응 |
|---|---|---|
| OperationsShell | Center | AppShell 확장 |
| WorkbenchLayout | 3열 | InboxPage 레이아웃 일반화 |
| WorkQueue / Item | 큐 | Inbox 좌열 + FilterChip |
| CaseHeader | 업무 헤더 | DisputeSummaryBar |
| AssigneeControl | 배정 | assign/takeover (분쟁 1차) |
| User/Trade/Partner SummaryCard | 요약 | Inspector · WidgetCard |
| WalletSummary / LedgerPreview | 자산 | BalanceSummaryCard, coin panels |
| ReviewPanel | 심사 | AccountReviewPanel 등 |
| ConversationPanel | 채팅 | DisputeChatPane |
| EvidencePanel | 증빙 | DisputeEvidence |
| RecoveryPanel | 대사 | ReconciliationDetail 본문 |
| ActivityTimeline | 이력 | events 탭 + 소스 태그 |
| ActionDrawer / OutcomeNotice | 위험조치 | **이미 존재 — 신규 금지** |
| InternalNote | 내부메모 | chat isInternal |

`*SummaryCard`는 presentational. fetch는 feature container/hooks.

---

## 13. 화면 Wireframe · 인터랙션 요지

| # | 화면 | 왜 | 첫 화면 · 중요 행동 | 완료 후 |
|---|---|---|---|---|
| 1 | Operations Center `/ops` | 출근·우선순위 | KPI+큐 카드+내담당 → 카드 클릭 | Center 잔류 |
| 2 | Workbench | 해결 공간 | Queue 선택 → Main+Inspector | 다음 큐/스택 |
| 3 | Review | 가입·계좌 | 비교+Checklist → Approve/Reject Drawer | 다음 대기 건 |
| 4 | Inquiry Conv | Phase4 응대 | Chat · 거래 없으면 링크 CTA만 | 문의 종결 |
| 5 | Dispute | 현 Inbox 유지 | Center/검색 deep-link만 추가 | |
| 6 | Investigation | 매칭·거래 | 관계+attempts → TradeActionDrawer | |
| 7 | Coin 조사 | 원장 | Wallet+Lot → Lot Drawer. Debit은 정책 전 비활성 | |
| 8 | 업체 연결 | link | 테이블 · unlink는 정책 후 | |
| 9 | Recovery | 전환 장애 | recon 상세 이식 · Exchange 필터 | |
| 10 | 정산 Specialized | 대량·정책 | Accrual·SETTLED — Workbench 편입 금지 | |
| 11 | 통합 검색 | 전화·외부번호 | 그룹 결과 · §10 규칙 | |
| 12 | 인계 | 연속 | 분쟁 takeover. 타 유형은 Phase4 | |

---

## 14. Task Flow S01–S32 (설계 관점)

공통 정상:

```mermaid
flowchart TD
  A[발견: Center/알림/검색] --> B[Workbench 선택]
  B --> C[Context 파악]
  C --> D{정보 충분?}
  D -->|No| E[요청/재조회]
  E --> C
  D -->|Yes| F[Action+권한]
  F --> G[실행+검증]
  G --> H[종결/대기/인계]
```

| ID | Workspace | 기존 API로 완료? | 추가 | 종료 조건 |
|---|---|---|---|---|
| S01 가입 | Review | ✅ | — | 승인+안내 |
| S02 재신청 | Review | ⚠ | 이력 타임라인 | 재승인/반려 |
| S03 계좌 | Review | ✅ | 알림 link | approve/reject |
| S04 정지+거래 | Inv | ⚠ | 진행거래 패널 | 정책적 정지 |
| S05 매칭실패 | Inv | ⚠ 조회 | attempts UI | 안내 |
| S06 입금초과 | Inv/Rec | ⚠ API만 | UI 연결 | late/unpaid/dispute |
| S07 판매자무응답 | Conv/Inv | ⚠~✅ | — | 분쟁/강제 |
| S08–S09 취소류 | Inv | ⚠ | — | 상태·이벤트 확인 |
| S10 이전오류 | Inv/Rec | ⚠ | 재조회 UX | COMPLETED+원장 |
| S11 잠금 | Inv | ⚠ | lock 요약 | 잠금=기대치 |
| S12 분쟁접수 | Conv | ✅ | Center | 배정 |
| S13 증빙 | Conv | ⚠ | EVIDENCE CTA | 충분 증빙 |
| S14 강제완/취 | Conv+Drawer | ✅ 리더 | 원장 체크 | resolve+검증 |
| S15 동시접근 | Conv | ⚠ | stale 배너 | 단일 담당 |
| S16 수동지급 | Inv+Drawer | ⚠ credit | debit 정책 | ledger+audit |
| S17 불일치 | Inv | ❌ | 검증 API | 보고서 |
| S18 업체등록 | Specialized | ✅ | — | ACTIVE+멤버 |
| S19 SDK | Inv/Rec | ⚠ | Job/로그 | 설정수정 |
| S20 연결충돌 | Inv | ⚠ | unlink UI | 단일 ACTIVE |
| S21–22 전환성공 | Recovery | ⚠ | Admin exchanges | COMPLETED |
| S23 Timeout | Recovery | ✅ sync | 발견성 | settle/확정실패 |
| S24 중복 | Recovery | ⚠ | Attempt UI | 단일 결과 |
| S25 음수 | Inv | ⚠ | ledger | limit 내 |
| S26 업체지급 | — | ❌ | 정책+API | — |
| S27 수수료 | Specialized | ✅ | — | 새 정책 |
| S28–29 정산 | Specialized | ❌ | Accrual UI | SETTLED/입금 |
| S30 단순문의 | Conv | ❌ | inquiry | 문의종결 |
| S31 권한 | — | ⚠ | 요청채널 | 리더처리 |
| S32 인계 | Conv | ⚠ 분쟁만 | Case assignee | 새 담당 |

---

## 15. API 연결 전략

| 방식 | 초기비용 | 성능 | 정합 | 권장 시점 |
|---|---|---|---|---|
| **A 병렬 도메인 API** | 낮음 | N요청 | 클라 조립 | **Phase 0–2** (Inbox가 이미 A) |
| **B Context BFF** | 중 | 1라운드 | 서버 조립 | Inspector fetch 문제 시 |
| **C Case+Context** | 높음 | 좋음 | Case 진실 | Phase 4 |

| UI 행동 | 기존 API | 신규 | 갱신 |
|---|---|---|---|
| Center 로드 | ops-summary | +recon/timeouts 필드 | 30s |
| 분쟁 열기 | disputes, trades | — | WS+invalidate |
| 계좌 승인 | bank approve | — | queue+user |
| RECON sync | sync-partner-result | — | recon detail |
| Exchange 목록 | 포털만 | **Admin GET** | partner tab |
| 검색 | 부분 | **admin/search** | — |
| 문의 Queue/열기 | 없음 | `/admin/support/conversations` (API-CS) | 폴링/WS |
| 문의 메시지 | 없음 | messages + `isInternal` | invalidate |
| 문의 종결·escalate | 없음 | close / escalate (Phase4) | queue |

UI 하나를 위해 기존 API 전체 재설계 금지.

---

## 16. AS-IS vs TO-BE (정성, 런타임 수치 아님)

| 업무군 | AS-IS | TO-BE | 개선 축 |
|---|---|---|---|
| 출근 | 메뉴 순회 | Center 1화면 | 발견성 |
| 분쟁+원장 | Inbox↔User 왕복 | Inspector+스택 | 이동↓ |
| RECON | 직접 URL | Center+알림 | 발견성 |
| 전화 문의 | 어디 검색? | 통합검색 | 진입 |
| 멀티태스킹 | 기억 의존 | 최근5+보류 | 재개 |
| 정산 | 불가 | Specialized Phase5 | 완료성 |

정량 측정은 staging 클릭패스 후.

---

## 17. 단계별 구현

### Phase 0 — 안정화·발견성 (Case DB 없음) ✅ 2026-11-26
- 알림 deep-link, ops-summary 확장, timeouts UI, audit-logs 탭, debit 정책 표기, Exchange Admin list  
- **완료:** S03/S06/S23을 알림·KPI로 발견  
- 파일 예: `NotificationBell`, `HeaderMetrics`, trades timeouts, partners exchanges, `UserAuditTab`  
- AD-* 정합: AD-2 `[x]`, AD-3 `[x]`, AD-8 `[~]`(Job 이상 잔여) 및 감사 P0  
- **배포 전:** migration `AddAdminOpsNotificationTypes` 적용

### Phase 1 — Workbench 셸 ✅ 2026-11-26
- InboxLayout → `WorkbenchLayout`, URL `type+id`, 최근 스택, returnUrl  
- **완료:** 분쟁과 동일 셸로 Review 슬롯 가능 (`/workbench`, stub types)  
- API: A(기존)  
- `/inbox` → `/workbench?type=dispute` redirect

### Phase 1.5 — 정보 위계 퀵윈 ✅ 2026-11-26
- 미선택 시 Inspector 숨김 + `NextActionPanel`(ops-summary 유도)
- Header KPI 4개로 축소 · Workbench 현황 스트립 · 유형 탭 중립화
- Sidebar「운영 > 워크벤치」승격 · 분쟁 필터 축(범위 vs 긴급) 분리
- 제외: 통합 Queue · Center · 검색 (Phase 2–3)

### Phase 2a — Task-first 통합 Queue ✅ 2026-11-26
- 기본 진입 `type=all` · 탭 카운트 단일화 · Header 위험 2개
- `WorkQueueItem` FE Adapter(유형별 최대 30 merge) · Case DB 없음
- 분쟁 Conversation + 가입 Review 임베드 · 기타는 기존 페이지 CTA
- Workbench=Action / Sidebar 관리 페이지=Data

### Phase 2b — 유형별 Workspace 본문
- Review: bank/purchases 풀임베드 · Recovery: recon · Investigation: timeout  
- **완료:** S01/S03/S12/S14/S23 Workbench 연속

### Phase 3 — Operations Center + 검색
- `/` = Center, 통합검색  
- **완료:** 출근 시나리오  
- AD-5 정합

### Phase 4 — 문의·배정·Case 검증
- **API-CS + AD-CS:** `support_conversations` PoC · Workbench `type=inquiry` Conversation 셸  
  - 상세 슬라이스·계약: [`support.md`](../../brit-front/docs/domains/support.md) §9–§14 · 백로그 **AD-CS**  
- 인계·보류·close·escalate (Inquiry). 분쟁 테이블에 문의 삽입 금지  
- 소비자: 가이드 완료 → **FE-CS-3** 실채팅 (티켓 폼 없음)  
- `ops-summary`: `openInquiries` / `unassignedInquiries` (후속)  
- 검증 후 필요 시에만 공통 `ops_cases` (담당·SLA 다도메인). **검증 없이 Case 테이블 확정 금지**

### Phase 5 — 정산·자동화
- Accrual UI, SETTLED 정책, 분석 · AD-7

---

## 18. QA · 운영 검증

| 세트 | 시나리오 | 통과 기준 |
|---|---|---|
| 발견 | Center → 각 큐 | 3클릭 내 Workbench |
| 연속성 | 분쟁→구매자 coin→복귀 | draft·선택 id 유지 |
| 자산 | S14 후 ledger | 검증 전 “완료” 불가 |
| Recovery | S23 sync timeout | Unknown→재조회, 이중 settle 방지 |
| 권한 | 비리더 강제완료 | CTA 숨김/disable |
| 회귀 | approvals 구 URL | redirect 후 동일 처리 |

---

## 19. 금지 사항 (설계·구현 공통)

- 감사 결과 단순 반복만 하고 설계하지 않기  
- 모든 업무를 분쟁·채팅으로 강제  
- 단일 거대 컴포넌트 / 360 이유 없는 제거  
- 모든 데이터 동시 노출 / Drawer 무한 중첩  
- API 존재 = 업무 완성으로 단정  
- 모든 문제를 강제완료·강제취소로 해결  
- 미확정 자산 조치 임의 구현  
- 검증 없이 Case 테이블 확정  
- 이 문서만으로 프로덕션 스키마 확정

---

## 20. 감사 ↔ Phase 2 매핑

| 감사 발견 | Phase 2 응답 |
|---|---|
| 홈·통합 Queue 없음 | Operations Center + 가상 Queue |
| Inbox만 Workbench형 | 셸 일반화, 분쟁=Conversation |
| 360 강함 | Explorer 유지, Context C경로 |
| Exchange/Accrual/문의 갭 | Phase 0·2·4·5 분산 |
| 알림 deep-link 협소 | Phase 0 필수 |
| Case 테이블 유혹 | Phase 4까지 비확정 |

---

## 변경 이력

| 날짜 | 내용 |
|---|---|
| 2026-11-26 | v1.0 — 운영 감사 후 Phase 2 UX·IA·Workbench·단계 계획 고정 |
| 2026-12-03 | §9 Inquiry Workbench·escalate·데이터 경계 · Phase 4 = API-CS/AD-CS · support.md §9–§15 정합 |
