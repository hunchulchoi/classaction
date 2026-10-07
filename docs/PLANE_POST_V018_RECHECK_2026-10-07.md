# v0.1.8 운영 재검증 (Plane 재확인 #6 후)

`v0.1.8` 푸시 후 운영 앱 응답을 확인했다. 이전 recheck6 기록의 404·검색 0건 관찰은 이 배포 전 상태였다.

## #55 검색 색인

재시드된 현재 원본 ID를 운영 공개 API에서 확인했다. 검색어별 결과:

- 삼성물산: lawsuits 2·3·4 및 FAQ 3·4
- 롯데카드: lawsuit 7, notices 3·4
- 티빙: lawsuit 6, notice 2
- 합병: lawsuits 2·3·4 및 FAQ 3·4
- 쿠팡: lawsuit 1, FAQ 1, notices 1·4·5
- FAQ 답변: 참가비 → FAQ 1, 카페 → FAQ 2, 변론기일 → FAQ 3
- 롯데 자동완성: lawsuit 7, notices 3·4

모든 API 응답은 HTTP 200이며 빈 목록이 아니다. v0.1.8 서버 시작 재색인과 저장 훅이 재시드 후 문서를 복구한다. #55를 Done으로 이동한다.

## #57 사이트 설정 접근

- 익명 REST `GET /api/globals/site-settings`: HTTP 403, contactEmail 값 없음.
- 익명 GraphQL `SiteSetting { contactEmail }`: GraphQL 오류에 권한 거부 403, `data.SiteSetting=null`.
- 공개 홈페이지 렌더는 HTTP 200. 현재 관리자 전용 설정 조회 제한은 공개 화면 렌더링을 막지 않는다.

#57을 Done으로 이동한다.

## #49·#56 관리자 사건 목록

실제 데모 관리자 브라우저의 전체 사건 목록은 8건, `lawsuits/null` 링크 0개다. 보관함은 정확한 필터가 적용되고 삭제 상태 안내와 빈 결과 메시지를 표시한다. 현재 재시드된 데이터에는 보관 문서가 0건이라 “삭제 문서만 표시”를 운영 데이터로 end-to-end 검증할 fixture가 없다. 소스에는 서버 `baseFilter`와 `id.exists` parent 조건이 배포됐고 회귀 테스트/로컬 실브라우저 검증을 통과했다.

#49는 보관 문서를 갖춘 QA fixture로 재검할 때까지 In Progress로 둔다. #56은 Done 상태를 유지한다.

## 다른 팝업 QA

최신 Plane 상태에서 #43·#44·#51·#54는 Done이다. v0.1.8 공개 홈페이지가 HTTP 200을 반환한다. 앞선 운영/로컬 재확인 결과를 각 Plane 댓글에서 확인할 수 있다.

## 참고

- 원본 문서나 검색 색인을 이 재검 과정에서 직접 변경하지 않았다. 검색 결과는 v0.1.8의 자동 재색인 완료 후 읽기 전용 확인이다.
- 화면/UI 확인은 별도 데모 관리자 계정으로 읽기만 수행했다.

- 375px 운영 브라우저에서 페이지 상단·푸터 데모 안내 2개, 공식 링크, JS 오류 0 확인.
