# 운영 인계 노트 (DOC-001/REL-001 보조)

작성일: 2026-10-06 · 대상: 인수인계 기술 담당

## 구성 요소

- Next.js 16 + Payload CMS 3 (Node 24, TypeScript)
- PostgreSQL 17 (`DATABASE_URL`), 마이그레이션 `npm run payload:migrate`
- MinIO/S3 호환 미디어 (`S3_*` 환경변수, 공개 읽기 버킷)
- OpenSearch 2.x + nori (`OPENSEARCH_URL`, `OPENSEARCH_INDEX`) — 재생성 가능 파생 데이터

## 실행·배포

- 개발: `docker compose -f compose.dev.yaml up -d` → `npm run dev`
- 검증: `npm test` · `npm run typecheck` · `npm run lint` · `npm run build`
- 실행: `npm run payload:migrate` 후 `next start`(standalone은 OPS-001/SYS-302에서 별도 확인 — 알려진 추적 이슈 있음)

## 데이터 보존 규칙

- 모든 삭제는 소프트 삭제 — 하드 삭제 코드 없음. 복구는 관리자 UI 복원만.
- 감사 로그는 불변(수정·삭제 코드 없음). 외부 백업에서만 변경 가능.
- 검색 색인은 언제든 삭제·재구축 가능 — 원본은 PostgreSQL. 전체 재색인은 문서 터치 스크립트 또는 향후 배치로.

## 외부 종속성

- 신청은 외부 폼(모두싸인 등) — 실제 URL을 사건별 `applicationUrl`에 입력 필요
- MinIO 버킷·익명 다운로드 정책 필요 (`docs/MEDIA_STORAGE.md` 참조)
- 도메인·SSL·CDN(SYS-302)·Search Console 등록은 배포 단계에서 진행

## 알려진 잔여

- standalone 빌드 경로(`next start`는 정상 — OPS 배포 방식 확정 시 재확인)
- 부모 사건 발행 상태 변경 시 자식 공지/FAQ 재색인(현재 자식 저장 시 재검사)
- Nori 한국어 검색 품질 검수·카테고리 필터 UI
- 관리자 계정 초기 생성 절차(`payload create` 또는 관리자 시딩)
