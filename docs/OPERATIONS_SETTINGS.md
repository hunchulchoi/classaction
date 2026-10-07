# 운영 공통 설정·담당자·캐시 판정 (OPS-001)

작성일: 2026-10-06 · 이슈: WK158838-31 [OPS-001]

## 결정

- **담당자 선택**: `assignee`(users 관계, 선택)를 사건·공지·FAQ에 추가. 비어 있으면 목록에서 미배정으로 확인 가능. 감사 로그의 `actor`는 계속 실제 작업 계정을 기록하며, 담당자 지정은 작업자 식별을 대체하지 않는다.
- **운영 스위치 화면**: SiteSettings 글로벌이 CTA 전체 OFF(`mainCtaEnabled`)·CTA 문구·배너 노출 개수(`bannerDisplayLimit`)·법인 고지 문구를 관리. `admin.hidden`으로 편집자에게 숨기고 `update: canManageUsers`로 관리자만 수정. 공통 고지는 WEB-003의 SiteFooter, CTA/배너는 UI-201/203에서 즉시 반영된다.
- **권한별 숨김·읽기·수정**: 기존 `canManageSensitiveContent`/`canUpdateContent`·필드 access와 필드 validate(기간 역전·URL·슬러그·배너 개수 상한)로 커버.
- **캐시 갱신 표시**: 현재 모든 공개 페이지가 `force-dynamic`(서버 재조회)이며 CDN/ISR 캐시가 없어, 저장 즉시 공개 반영이 구조적으로 보장되어 "갱신 결과 표시" 대상이 없다. SYS-302/OPS 배포로 캐시 계층이 생기면 `afterChange` 훅에 무효화 호출과 실패 표시를 추가한다(후크 위치는 준비됨).

## 검증 상태

- `tests/collections.test.ts` 13번째 테스트: 3 컬렉션 assignee 존재·users 관계·선택 필드.
- `npm test` 97개, typecheck, lint, build 통과. 마이그레이션 `20261006_132032_add_assignee`.
- 잔여: CDN/캐시 도입 시 갱신 이벤트·실패 재시도 표시, 미배정 목록 뷰 필터.

2026-10-07 재확인 #4: 사이트 설정 익명 API 제한 — [후속 수정](PLANE_RECHECK4_FIXES_2026-10-07.md).
