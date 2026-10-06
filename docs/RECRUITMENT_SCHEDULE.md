# 모집 자동 마감·서버 상태 판정·정렬 엔진 (CMS-104)

작성일: 2026-10-06 · 이슈: WK158838-4 [CMS-104] · 기준 정책: `docs/CONTENT_STATE_POLICIES.md` §3

## 결정

- 모집 상태 판정을 한곳(`src/recruitment/status.ts`)에 모아 목록·상세·CTA·스케줄러가 동일 규칙을 쓴다.
- 마감 시각은 UTC instant 비교(`now >= deadline`). 날짜 전용 문자열은 종료일 다음 날 `00:00 Asia/Seoul`, 오프셋 없는 시각은 KST로 해석하고 명시 오프셋은 그대로 둔다(`deadlineInstant`). 해석 불가한 값은 마감도 CTA도 유도하지 않는다.
- 조회 보정: `applyEffectiveRecruitmentStatus` afterRead 훅이 **비인증 응답에서만** `recruiting`+기한 경과를 `recruitmentClosed`로 치환한다. 직원 조회는 저장값을 그대로 봐야 편집 폼이 보정값을 다시 저장하지 않고, 판정 필드(`recruitmentStatus`·`recruitmentDeadline`)가 빠진 부분 조회는 건드리지 않는다.
- 주기 작업: Payload jobs의 `closeExpiredRecruitment` 태스크가 10분마다 스케줄되고 `autoRun`이 1분마다 큐를 실행한다. `payload.db.updateMany`로 조건을 쓰기 시점에 평가하는 단일 조건부 UPDATE를 수행해 멱등성과 동시 변경 안전을 확보하고, 실패는 예외로 재시도(최대 2회)된다. 작업 기록은 `payload-jobs`에, 변경당 1건의 감사 기록(`reason: 모집 기한 경과 자동 마감`)을 직접 남긴다.
- 정렬: `comparePublicLawsuits` — 모집중→진행중→모집마감→종결 → 최신 발행순 → slug 오름차. 유효 상태로 평가하고 미등록 상태는 최하위로 보낸다.
- CTA: `isCtaCandidate` — 발행·미삭제·유효모집중·showCTA·http/https 신청 URL·해석 가능한 기한.
- 잔여 한계: REST `where` 필터는 저장 상태를 기준으로 하므로 잡 실행 전에는 `recruitmentStatus=recruiting` 필터가 만료 문서를 포함할 수 있다. 공개 UI는 유효 상태 기준 필터(이 모듈 헬퍼)를 사용해야 한다.

## 파일

- `src/recruitment/status.ts`: 판정·정렬·CTA·where 빌더
- `src/hooks/apply-effective-recruitment.ts`: afterRead 보정
- `src/jobs/close-expired-recruitment.ts`: 스케줄 태스크(`retries: 2`, `*/10 * * * *`)
- `src/payload.config.ts`: `jobs.tasks` + `autoRun`(1분). Next 런타임이 `initReq(cron:true)`로 크론을 초기화한다.
- `src/migrations/20261006_123658_add_jobs_queue.ts`: `payload-jobs` 컬렉션

## 검증 상태

- `tests/recruitment.test.ts` 12개: KST 경계 환산(윤년/월말/무효 입력), 경계 시각 마감 판정, 다른 상태 불변, 정렬 순서·동률, CTA 6개 차단 조건, where 형태, afterRead 훅, 태스크 핸들러/재시도/스케줄.
- 로컬 DB 검증: 과거 기한 문서 생성 → `payload.jobs.queue`+`run` → `status: success` · 시스템 감사 기록 생성 확인 → 후속 실행은 매칭 0건(멱등).
- `npm test` 56개, typecheck, lint, build 통과.
- 운영 참고: 크론은 Payload 초기화(`initReq(cron:true)`, 첫 요청 시점) 후 살아 있는 프로세스에서 자체 실행된다.
