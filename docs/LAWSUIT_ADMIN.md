# 사건 기본정보 관리자 화면 (CMS-106)

작성일: 2026-10-06 · 이슈: WK158838-19 [CMS-106]

## 결정

- 비개발자가 제목·유형·모집기간·slug만 입력하면 `/case/[slug]` 공개 대상이 되도록 기본정보 필드를 한국어 라벨·설명과 함께 정리했다.
- `category` 필수 셀렉트: `securities`(증권관련집단소송)·`derivative`(주주대표소송)·`consumer`(소비자)·`privacy`(개인정보)·`etc`(기타). WEB-001 필터와 SEARCH-001 카테고리 연동이 이 값을 기준으로 한다.
- `recruitmentStart`(선택) 추가로 모집기간 표시. `recruitmentDeadline` 필드 검증이 시작일 역전을 "모집 시작일이 마감일보다 늦을 수 없습니다."로 차단한다.
- `slug`: 영문 소문자·숫자·하이픈 형식 검증 + `ensureUniqueSlug` beforeValidate 훅이 트림/소문자화 후 중복을 `ValidationError(400)` "이미 사용 중인 공개 주소입니다."로 반환한다. DB 유니크는 백업 방어선.
- `publishedAt`: `stampPublishedAt` 훅이 최초 발행 전환 시에만 자동 기록(읽기 전용). 공개 정렬 `comparePublicLawsuits`의 그룹 내 정렬 기준으로 사용한다.
- 관리 목록: `defaultColumns`(제목·유형·모집상태·게시상태·수정일), `listSearchableFields`(제목·slug·요약). 필터는 필드 인덱스(category·recruitmentStatus·publicationStatus·deletedAt)로 제공된다.
- 삭제/복원·게시 상태 권한은 기존 정책(관리자 전용 민감 필드)을 유지한다.

## 검증 상태

- `tests/lawsuit-admin.test.ts` 6개: 카테고리 계약, 기간 역전 한국어 오류, slug 형식, 중복 400 한국어 메시지·정규화, 발행 스탬프 1회성, 목록 컬럼/검색.
- 실DB 검증: 발행 저장 → `publishedAt` 자동 기록, 동일 slug 재생성 → 400 한국어 필드 오류, 기간 역전 저장 → 필드 오류 차단.
- `npm test` 67개, typecheck, lint, build 통과. 마이그레이션 `20261006_125014_add_lawsuit_category_period`(기존 행은 `etc` 기본값).

## 2026-10-07 작성 UX 개선

제목·대표 사진·요약·본문을 메인 작성 영역으로, 게시·담당·사건 설정을 오른쪽 그룹으로 이동했다. 제목만 입력하면 공개 주소가 생성되고 제목 변경으로 기존 링크가 바뀌지 않는다. 일자 등 연관 입력은 가로로 묶었다. 기존 API 경로·권한·검증은 유지한다. 상세 기준: [블로그 작성 CMS](CMS_AUTHORING_UX.md).
