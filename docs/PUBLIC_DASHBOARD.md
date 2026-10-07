# 공개 사건 대시보드 (WEB-001)

작성일: 2026-10-06 · 이슈: WK158838-26 [WEB-001]

## 결정

- `/`는 서버 컴포넌트(`force-dynamic`)로 렌더하고, Payload 로컬 API로 `publicationStatus=published` + `deletedAt 없음`만 조회한다. 미삭제·비공개 문서는 쿼리 레벨에서 차단.
- 카드 계약(`src/lawsuits/public.ts`): 카테고리·상태 라벨은 컬렉션 options에서 파생(단일 원본), 스테퍼 라벨 `원고 모집→모집 마감→소송 진행→판결`, PAGE_SIZE 9.
- 필터/정렬: `category`·`status` 쿼리스트링은 `parseLawsuitFilters`가 화이트리스트 검증, 상태는 afterRead 훅이 보정한 유효 상태 기준으로 메모리 필터(유효 상태는 DB 컬럼과 다를 수 있어 SQL 필터 대신). 정렬은 공용 `comparePublicLawsuits`(모집중→진행중→마감→종결, 그룹 내 최신 발행순).
- 카드: 대표이미지(실패 시 `card-image--empty` 대체), 카테고리·상태 배지, 4단계 스테퍼(`aria-current="step"`), 제목·요약 2줄, 모집 기간, 안내/공지/FAQ 퀵링크(`/case/[slug]`).
- URL 상태 유지: GET 폼 필터 + 페이지 링크가 필터를 함께 전달. 로딩 `loading.tsx`, 오류 재시도 `error.tsx`, 빈 목록/필터 0건 상태 분리.
- 반응형: 3열 → 900px 2열 → 620px 1열, 카드 스테퍼·필터는 320px에서 넘침 없음.

## 검증 상태

- `tests/public-dashboard.test.ts` 6개: 상수 계약, 파라미터 검증/클램프, 조합 필터, 기간 포맷, 스테퍼 클램프, 공유 정렬 순서.
- dev 서버 실검증: 3개 데모 사건 카드·배지·스테퍼 렌더, `?category=derivative` 1건, `?status=concluded` 1건, 조합 0건 빈 상태.
- `npm test` 80개, typecheck, lint, build 통과.
- 데모 사건 3건(demo-coupang/demo-derivative/demo-closed)이 DB에 발행 상태로 남아 있음 — WEB-002 상세 검증에 재사용.

## 상세·공지 페이지 (WEB-002)

- `/case/[slug]`: `publicLawsuitBySlugWhere`(slug+발행+미삭제)로 조회, 없으면 `notFound()`. `generateMetadata`에서도 `notFound()` — 스트리밍 시작 후 본문만 404가 되는 사고 방지.
- 히어로: 대표이미지, 카테고리·상태 배지, 제목·요약·모집기간·스테퍼, `isCtaCandidate && showCTA && applicationUrl`일 때 신청 버튼(noopener).
- 탭: `#info`(RichContent+context) `#notices`(publicNoticesWhere+N 배지 링크) `#faq`(sortOrder 아코디언) — 카드 퀵링크와 동일 앵커.
- `/notices/[slug]`: 사건번호 말머리·제목·게시일·본문 + 해당 사건 공지 섹션 복귀 링크.
- `loading.tsx`는 `(home)` 그룹으로 이동 — 그룹 전체 Suspense 조기 플러시로 404 상태가 200이 되는 문제 차단.
- 알려진 이슈: 이 Next 버전의 standalone 출력이 라우트 그룹 경로에서 client reference manifest를 못 찾아 `/notices/[slug]`가 500이 된다. `next start`는 정상. OPS-001 배포 결정 시 standalone vs `next start` 재검증 필요.

## 공통 법인 고지 푸터 (WEB-003)

- 법인 정보는 SiteSettings 글로벌(`legalName`·`representative`·`address`·`businessNumber`·`legalNote`)에만 둔다. 본문 컬렉션과 무관하므로 사건 삭제·수정과 무관하게 유지된다.
- `update: canManageUsers`로 관리자만 변경(편집자 요청은 서버 거부), `SiteFooter` 서버 컴포넌트가 모든 공개 페이지에 동일 문구를 출력한다.
- `padding-bottom: 72px + safe-area`로 향후 고정 CTA/배너와의 겹침을 예방한다.
- 잔여: 발주처 법무 담당의 최종 문구 확정 필요(현재 기본값만 설정).

## 2026-10-07 참조 디자인 복원

기존 화면 스타일 결정은 [참조 데모 디자인 복원](REFERENCE_DESIGN_RESTORE.md)으로 갱신했다. 데모의 3단 헤더·모집 사건 배너·상태 pill·카드 내부 이미지/진행선/3개 버튼·상세 탭을 적용했다. 헤더에는 사용자 지정 공식 법인 로고를 사용하고, 생성한 주제별 WebP를 대표 이미지 미등록 사건에 표시한다. `/notices` 공개 목록과 공식 로고 기반 favicon도 추가했다.
