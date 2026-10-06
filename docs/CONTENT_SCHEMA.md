# 콘텐츠 컬렉션 및 공개 API

- Plane 이슈: [BASE-002 — Payload 컬렉션·PostgreSQL 스키마·공개 API 설계](https://plane.devfor.link/zodiac/projects/1aff0317-47b7-417b-b1c0-28aca5566975/issues/ae2a077b-0516-4ec2-97f7-ad1c65de2b24)
- 기준일: 2026-10-06

## 데이터 모델

| Payload 리소스 | 주요 데이터 및 관계 |
|---|---|
| `lawsuits` | 고유 slug, 제목/요약, 대표 이미지와 본문 이미지 관계, 모집 마감 instant, 모집 상태, 독립 진행 단계(1–4), 블록 JSON, 외부 신청 URL, CTA 표시/우선순위, 게시 상태, 발행/소프트 삭제 시각 |
| `notices` | 고유 slug, 제목/블록 JSON, 대표/본문 이미지 관계, 선택 사건 관계, 게시 상태 및 소프트 삭제 시각 |
| `faqs` | 질문/답변 JSON, 본문 이미지 관계, 선택 사건 관계, 정렬 순서, 게시 상태 및 소프트 삭제 시각 |
| `popups` | 이미지, 게시 상태와 함께 `startAt <= 현재 < endAt` 기간에만 공개. 시작/종료 모두 필수이며 종료는 시작보다 뒤여야 함 |
| `banners` | 이미지, 상단/메인/하단 위치, 정렬 순서, 활성화 여부, 목적지 URL, 게시 상태 |
| `media` | MinIO object key, URL, MIME, 크기, 필수 대체 텍스트와 WebP 파생 이미지. 업로드/수정 관리자 전용, 공개 읽기 |
| `site-settings` global | 사이트명, 문의처, 전체 CTA, 배너 노출 상한(0–10) |
| `audit-logs` | 대상 컬렉션/ID, 생성·수정, 작업자, 시각, 변경 사유, 이전/이후 스냅샷 |
| `users` | Payload 인증 계정과 `admin`/`editor` 역할. 공개 접근 불가, 역할 변경은 관리자만 가능 |

Payload `createdAt`/`updatedAt`과 PostgreSQL 고유 slug 인덱스/관계 외래 키를 사용한다. 하드 삭제 API는 막고 `deletedAt` 설정으로 보관한다. 보존 기간이 확정되지 않아 영구 삭제 작업은 없다.

## 접근 제어

- 익명 조회는 사건·공지·FAQ·팝업·배너 중 `publicationStatus=published`이면서 `deletedAt`이 없는 데이터만 가능하다.
- 공개 팝업은 위 조건에 더해 시작 시각을 포함하고 종료 시각을 제외하는 UTC 기간 필터를 적용한다.
- 공개 배너는 발행 상태와 `isActive=true`도 요구한다.
- 관리자는 비공개/초안/보관 데이터를 관리한다. 편집자는 삭제되지 않은 데이터를 조회하고 초안을 생성·수정하지만, 발행·비공개 전환·보관·복원은 할 수 없다.
- `users` 계정 관리는 관리자만 가능하고 편집자는 자신의 계정만 조회할 수 있다. `audit-logs`는 관리자만 읽으며 쓰기는 콘텐츠 변경 hook에서만 수행한다.
- 콘텐츠의 `auditReason`과 상태·삭제 시각은 관리자만 읽거나 변경할 수 있다. 공개 콘텐츠 API와 편집자 응답에서 해당 필드는 제외된다.
- Payload 기본 `/api/users/first-register`는 403으로 닫는다. 최초 관리자는 비밀 환경 변수 `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`(16자 이상)를 `.env.local`에 일시 설정한 뒤 `npm run admin:create-first`로 생성한다. 생성 후 두 변수를 제거한다. PostgreSQL advisory lock으로 동시 실행을 직렬화하며, 계정이 이미 있으면 실패한다.
- 외부 신청/이동 URL은 절대 `http:`/`https:` URL만 허용한다. 진행 단계는 1–4 정수만 받는다.

## API

Payload REST API를 사용한다. 익명 읽기 예: `GET /api/lawsuits`, `GET /api/notices`, `GET /api/faqs`, `GET /api/popups`, `GET /api/banners`, `GET /api/globals/site-settings`. Payload collection access에서 공개 조건과 역할 제한을 서버가 강제한다. `/api/users`, `/api/audit-logs`, `/api/users/first-register`는 익명 요청에 403을 반환한다.

## 마이그레이션과 seed

- `src/payload.config.ts`의 `push: false`로 런타임 schema 자동 변경을 차단한다.
- 새 마이그레이션은 `npm run payload:migrate:create`로 생성하고 검토한다.
- 적용은 전용 `classaction` 데이터베이스에 대해 `npm run payload:migrate`로 한다. 다른 서비스 데이터가 있는 `color_cms`에는 적용하지 않는다.
- `npm run seed`는 사이트 기본 설정만 최초 생성한다. 관리자 계정과 법률/사건 콘텐츠는 만들지 않는다.
- 공유 `dev.devfor.link/classaction` DB에서 마이그레이션을 적용하고 재실행해 pending 변경이 없음을 확인했다. seed를 두 번 실행해도 `site_settings`는 1건이며, 사용자/사건/공지/FAQ/팝업/배너 데이터는 생성되지 않는다. REST 공개 조회는 200, 익명 `/api/users` 및 `/api/audit-logs`는 403을 반환한다.
- 단위/스키마 테스트: `npm test`. REST 통합 검증: 스키마 적용된 격리 DB를 대상으로 `RUN_DB_INTEGRATION=1 DATABASE_URL=... npm run test:integration`.

## 다음 연동

본문 JSON은 향후 CMS-101/102의 공통 블록 스키마에 맞춰 구체화한다. MinIO 미디어 라이브러리와 사건·공지·FAQ의 본문 이미지 관계, 사건/공지 대표 이미지, 팝업/배너 이미지를 제공한다. Payload 로컬 디스크에는 영구 파일을 저장하지 않는다.
