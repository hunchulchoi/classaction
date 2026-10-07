# Plane #55 검색 색인 누락 복구

## 원인

seed는 Payload create/update를 사용하지만 `_status`를 지정하지 않는다. 공개 정책은 `publicationStatus=published`와 비삭제 조건을 사용하므로 원본의 `_status=draft`도 공개될 수 있다. 기존 검색 훅은 기술적 draft 상태를 무조건 건너뛰어 이 문서를 놓쳤다. DB import 또는 검색 서비스 장애도 원본만 남길 수 있다.

저장 훅은 콜백 초안이 아닌 실제 저장 원본을 같은 요청/트랜잭션에서 읽도록 수정했다. 부모 변경 시 자식 전체 페이지를 처리한다. [검색 동기화 수정](PLANE_SEARCH_SYNC_FIX.md)을 참조한다.

## 재색인

- `npm run search:reindex`는 lawsuits/notices/faqs를 `draft:false`로 전체 페이지 조회한다. 공개·미삭제 원본과 공개 부모 조건을 적용한다. 기술적 `_status`가 아닌 업무 공개 정책을 따른다.
- 원본을 모두 읽은 뒤 문서를 고정 ID로 업서트한다. 모든 쓰기가 성공한 다음 더 이상 공개 원본이 아닌 관리 타입의 오래된 ID만 정리한다. 업서트 중 실패해도 기존 색인을 일괄 삭제하지 않는다.
- 타입/template은 기존 ensureSearchIndex를 사용한다. HTTP/timeout/삭제 부분 실패/version conflict/문서 쓰기 shard 실패/refresh 실패를 감지하며, refresh 성공 후에만 완료를 출력한다.
- 원본 DB는 읽기 전용으로 연결한다. DB 생성·extension·schema push·migration·jobs·자동 타입 생성 및 onInit을 비활성화한다. CLI는 `.env`를 자동 로드하지 않으며 운영 환경에서 설정을 주입한다.
- 오류 시 nonzero와 실패 단계만 출력한다. 원본 오류, URL, 응답 본문, 자격증명은 출력하지 않는다.

## 배포와 실행

Docker runtime에 scripts를 포함하고, 마이그레이션 후 검색이 설정되어 있으면 재색인 성공 후 웹 서버를 시작한다. 검색 설정을 의도적으로 생략한 환경에서는 재색인을 생략한다. 명령의 종료 코드 0과 `refreshed=true` 메시지가 완료 기준이다.

```bash
npm run search:reindex
```

원본 편집/seed/import 및 다른 재색인과 동시 실행하지 않는다. 원본 조회는 snapshot이 아니고 교체도 원자적이지 않으므로 동시 변경 시 다시 실행해야 한다. 대규모 데이터는 streaming/snapshot 및 alias 교체 전략이 필요하다.

## 실제 검증

- 테스트 실패부터 확인한 뒤 구현했고, 공개 seed 원본의 draft 메타데이터, 전체 페이지, 부모 공개 조건, 원본 조회 실패, 쓰기/refresh 오류 및 기존 색인 보존을 회귀 테스트로 검증했다.
- 환경 설정을 로그에 노출하지 않고 주입하여 실제 Payload/PostgreSQL/OpenSearch 재색인을 실행했다.
- 결과: `indexed=22, skipped=9, refreshed=true`, 종료 코드 0. FAQ answer 본문 추출 누락도 수정하여 참가비·카페·우편 단어로 FAQ 검색을 확인했다. 원본 DB와 QA 문서는 변경하지 않았다.
- 공개 검색 API와 자동완성 결과는 종합 문서 [재확인 #4 후속 수정](PLANE_RECHECK4_FIXES_2026-10-07.md)에 기록한다.
