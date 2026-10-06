# 초안 자동저장·발행·저장 충돌 처리 (CMS-112)

작성일: 2026-10-06 · 이슈: WK158838-25 [CMS-112]

## 결정

Payload 내장 버전·문서 잠금을 5개 작성 컬렉션(lawsuits·notices·faqs·popups·banners)에 적용했다. 브라우저 localStorage 복구본 대신 **서버 초안 버전**을 복구 경로로 선택 — 기기·계정을 넘어 살아남고 별도 정리 작업이 필요 없다.

```ts
versions: { drafts: { autosave: { interval: 1000 }, validate: false }, maxPerDoc: 100 },
lockDocuments: { duration: 300 },
```

### 초안이 공개 버전을 덮어쓰지 않는 이유

- `drafts` 활성화 시 수정 저장은 `_{collection}_v` 버전 테이블에만 기록되고 본문 테이블은 마지막 발행 상태를 유지한다.
- 공개 조회는 본문만 읽으므로, 자동저장된 내용이 발행 없이 공개될 경로가 없다. 실DB 검증으로 확인(초안 저장 후 본문 불변 → 발행 시 반영).
- `drafts.validate: false`로 불완전한 초안도 저장되고, 발행 커밋 시에만 필수값 검증이 실행된다.

### 충돌·복구

- `lockDocuments`(기본 300초): 다른 계정/창이 편집 중이면 잠금 안내와 인수(takeover) 선택지를 보여 조용한 덮어쓰기를 막는다.
- `maxPerDoc: 100`: 버전 기록 상한. 이전 버전 목록에서 복원 가능.
- 자동저장 주기 1초(디바운스). 주기·버전 상한·잠금 시간은 운영 합의 후 조정 가능.

### 공개 상태 모델과의 관계

- 공개 게이트는 기존 `publicationStatus`(draft/published/private)를 유지 — Payload `_status`는 기술적 저장 상태로 공개 여부와 분리된다. 발행 커밋과 `publicationStatus` 전환은 관리자가 함께 수행한다.
- 마이그레이션은 기존 발행 문서의 `_status`를 `published`로 백필해 목록 상태 표시를 맞춘다.

### 잔여

- 공개 캐시 무효화 이벤트: OPS-001 캐시 설계 시 `afterChange` 훅에서 연결한다. 현재 캐시 계층이 없어 후속 작업으로 남긴다.
- 브라우저 수동 검증(두 창 충돌·네트워크 중단·한글 입력)은 관리자 계정으로 배포 후 수행.
