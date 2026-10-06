# 모집 자동 마감·서버 상태 판정·정렬 엔진 (CMS-104)

작성일: 2026-10-06 · 이슈: WK158838-4 [CMS-104] · 기준 정책: `docs/CONTENT_STATE_POLICIES.md` §3

## 결정

- 모집 상태 판정을 한곳(`src/recruitment/status.ts`)에 모아 목록·상세·CTA·스케줄러가 동일 규칙을 쓴다.
- 마감 시각은 UTC instant 비교(`now >= deadline`). 날짜만 주어진 입력은 `kstDateToExclusiveDeadline`으로 종료일 다음 날 `00:00 Asia/Seoul` 배타 경계로 환산한다.
- 조회 보정: `applyEffectiveRecruitmentStatus` afterRead 훅이 응답에서만 `recruiting`+기한 경과를 `recruitmentClosed`로 치환한다. 저장값은 바꾸지 않아 스케줄러가 멈춰도 공개 노출이 어긋나지 않고, 수동 정정 시 저장 상태가 그대로 보인다.
- 주기 작업: Payload jobs의 `closeExpiredRecruitment` 태스크가 10분마다 스케줄되고 `autoRun`이 1분마다 큐를 실행한다. `where` 조건(`status=recruiting AND deadline<=now`) 자체로 멱등이며 실패 시 최대 2회 재시도, 작업 기록은 `payload-jobs` 컬렉션에 남는다. 변경은 `recordContentAudit` 훅을 거쳐 `actor=null`(시스템) 감사 기록을 만든다.
- 정렬: `comparePublicLawsuits` — 모집중→진행중→모집마감→종결 → 최신 발행순 → slug 오름차. 유효 상태로 평가하므로 미반영 마감도 올바른 그룹에 배치된다.
- CTA: `isCtaCandidate` — 발행·미삭제·유효모집중·showCTA·http/https 신청 URL.

## 파일

- `src/recruitment/status.ts`: 판정·정렬·CTA·where 빌더
- `src/hooks/apply-effective-recruitment.ts`: afterRead 보정
- `src/jobs/close-expired-recruitment.ts`: 스케줄 태스크(`retries: 2`, `*/10 * * * *`)
- `src/payload.config.ts`: `jobs.tasks` + `autoRun`(1분). Next 런타임이 `initReq(cron:true)`로 크론을 초기화한다.
- `src/migrations/20261006_123658_add_jobs_queue.ts`: `payload-jobs` 컬렉션

## 검증 상태

- `tests/recruitment.test.ts` 8개: KST 경계 환산(윤년/월말/무효 입력), 경계 시각 마감 판정, 다른 상태 불변, 정렬 순서·동률, CTA 6개 차단 조건, where 형태, afterRead 훅, 태스크 핸들러/재시도/스케줄.
- 로컬 DB 검증: 과거 기한 문서 생성 → `payload.jobs.queue`+`run` → `status: success` · 시스템 감사 기록 생성 확인 → 후속 실행은 매칭 0건(멱등).
- `npm test` 52개, typecheck, lint, build 통과.
- 운영 참고: 크론은 Next 서버 요청 처리 경로에서 초기화된다. 서버가 완전히 유휴하면 실행이 지연되나 조회 보정이 공백을 막는다.
