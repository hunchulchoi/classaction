# 관리자 사건 목록 재발·유령 행 수정 (#49·#56)

2026-10-07 재확인 #4 이후 수정.

## 원인과 처리

- `/admin/collections/lawsuits` 직접 진입은 custom status가 없어서 클라이언트 삭제 필터 effect가 동작하지 않았다. 관리자 read 권한은 보관된 문서도 허용하므로 기본 목록에 삭제 문서가 섞였다.
- Payload 3.90.2의 관리자 목록은 `draft:true`로 최신 버전 테이블을 읽으며, 부모 문서 없는 자동저장 버전을 `id: doc.parent`로 변환하여 null ID 행으로 표시한다.
- Lawsuits `admin.baseFilter`에 서버 조건을 추가했다. 기본 목록은 `deletedAt.exists=false`, 보관함은 true를 조회 전에 적용한다. 명시적 where 삭제 조건(혼합 OR 포함)은 보존한다.
- 관계 선택 모달은 별도 query 인자로 필터를 전달하므로 기본 삭제 조건을 강제하지 않는다. 정식 사건 목록 URL에만 기본 미삭제 범위를 적용한다.
- 모든 관리자 사건 목록에 `id.exists=true`를 적용한다. Payload가 초안 조회에서 id 조건을 parent 조건으로 변환하므로 부모 없는 버전은 페이지 수·행 결과에서 제외된다.
- 버전/문서는 삭제하지 않는다. 정상 문서에 연결된 초안은 유지하며 REST 공개 접근 권한도 변경하지 않는다.

## 검증

- 실패 테스트 먼저 추가하고 서버 baseFilter 구현 후 단위 테스트 통과.
- 실제 로컬 Payload 브라우저: 기본 목록 11행/삭제 배지 0개, 보관함 8행/삭제 배지 8개, 전체 사건 전환 11행/삭제 배지 0개.
- 각 경로 `lawsuits/null` 링크 0개, JS 오류 0건. QA 테스트 문서 20·21 변경 없이 확인.
- 설치된 Payload `appendVersionToQueryKey` 및 PostgreSQL `queryDrafts` 소스로 id→parent 동작 확인.
- 운영 배포 후 QA 재확인이 필요하다.
