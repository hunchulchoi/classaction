# 삭제 보관함·복원·감사 로그 (CMS-105)

작성일: 2026-10-06 · 이슈: WK158838-5 [CMS-105] · 기준 정책: `docs/CONTENT_STATE_POLICIES.md` §2·§5

## 결정

- 소프트 삭제는 `deletedAt` 설정, 복원은 해제다. 하드 삭제는 애초에 차단(`denyAccess`).
- `deletedBy`(users 관계, 시스템 전용 필드)를 5개 컬렉션(사건·공지·FAQ·팝업·배너)에 추가했다. `syncDeletedBy` 훅이 `deletedAt` 새로 설정 → `req.user.id` 기록, 해제 → `null` 정리. 키가 없는 부분 수정은 건드리지 않아 담당자 선택으로 계정 기록을 위장할 수 없다.
- 복원 충돌: `validateRestore`가 `deletedAt` 명시적 해제 시점에 미디어 관계(`featuredImage`/`bodyMedia`/`image`) 존재를 확인하고 끊겼으면 한국어 오류로 차단한다. slug는 DB 유니크 제약이 물리적으로 보장하므로 별도 검사가 없다.
- 보관함 UX: `deletedAt` 필드를 커스텀 컴포넌트(`DeletedAtField`)로 교체 — "보관함으로 이동/보관함에서 복원" 버튼이 폼 값을 바꾸고 저장 시 반영된다. 관리 목록에서 `deletedAt` 필터가 보관함 뷰 역할을 한다.
- 권한: 삭제/복원은 관리자 전용(필드 접근 제한)이며, 편집자는 삭제 문서를 조회도 못해 충돌을 만들지 않는다.
- 감사: `recordContentAudit`가 생성/수정(삭제·복원 포함)을 append-only `audit-logs`에 기록하고, 컬렉션 접근 제어가 읽기(admin)·쓰기·삭제를 모두 막아 편집자가 기록을 훼손할 수 없다. 자동 마감 작업도 동일 형식의 기록을 남긴다.
- 영구 삭제/보관 기간: 정책 미확정으로 자동 영구 삭제 없음.

## 연관 데이터 정책

- 사건 삭제는 공지·FAQ를 자동 삭제하지 않는다. 공지/FAQ는 각자 `deletedAt`으로 독립 관리하고, 공개 화면은 부모 사건의 공개 상태를 함께 확인해야 한다(WEB 계열 이슈의 계약).
- 미디어 파일은 삭제하지 않는다(미디어 정리 정책 미확정 — CMS-105 미정 항목).

## 검증 상태

- `tests/soft-delete.test.ts` 5개: actor 기록/해제, 부분 수정 무시, 미디어 끊김 복원 차단, 복원 명시 해제만 트리거, 5개 컬렉션 계약.
- 실DB 검증: 발행 배너 공개 조회 1건 → `deletedAt` 설정 후 공개 조회 0건(즉시 제외) → 해제 후 다시 1건, `deletedBy` 추적 정상.
- `npm test` 61개, typecheck, lint, build 통과.
