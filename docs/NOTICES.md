# 사건 공지·사건번호 말머리·N 배지 (CMS-111)

작성일: 2026-10-06 · 이슈: WK158838-24 [CMS-111]

## 결정

- 공지 범위는 `lawsuit` 관계(FK, 필수)로만 정한다. 같은 사건번호 문자열을 써도 다른 사건 공지가 섞이지 않는다. `caseNumber`는 표시용 말머리 필드(선택, 인덱스)다.
- 공용 조회 조건은 `publicNoticesWhere(lawsuitId)`(`src/notices/queries.ts`): 연결 사건 + 발행 + 미삭제. 상세 탭과 notices 프리셋 블록이 같은 조건을 쓴다.
- N 배지: `isNewNotice` — 서버 게시시각(`publishedAt`) 기준 `NOTICE_NEW_BADGE_DAYS = 7`일 미만. 정확히 7일 경과 시점부터 해제, 미발행/파싱 불가는 배지 없음. 제안값이므로 상수로 분리해 확정 시 조정한다.
- `publishedAt`은 `stampPublishedAt` 훅이 최초 발행 시 자동 기록(공지·사건 동일 규칙).
- notices 프리셋 블록: `context.noticeItems`(title·slug·publishedAt·isNew)를 링크 목록으로 렌더하고 신규 공지에 `pb-badge--new` N 배지를 붙인다. 목록 없으면 "등록된 공지가 없습니다." 표시.
- 비공개·삭제 공지는 공용 조건과 기존 접근 제어로 이중 차단된다.

## 검증 상태

- `tests/notices.test.ts` 4개: N 배지 경계(7일 미만/정각/미발행/파싱불가), 공용 조건 형태, 표시 필드 매핑, caseNumber 필드+발행 스탬프 훅 연결.
- `tests/rich-content.test.ts`: notices 블록 목록·N 배지·링크 렌더.
- `npm test` 72개, typecheck, lint, build 통과. 마이그레이션 `20261006_125536_add_notice_case_number`.
- 잔여: `caseNumber` 표시 위치·N 배지 시각은 WEB-002/스타일 단계에서 확정. N 배지 기간은 발주처 최종 확정 필요(7일 제안값).
