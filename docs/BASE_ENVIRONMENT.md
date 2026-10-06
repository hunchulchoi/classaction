# 개발 환경 및 CI 기준

- 저장소: Forgejo (`origin` remote). CI workflow는 `.forgejo/workflows/ci.yml`에 둔다.
- Runtime: Node 24.21.0; Payload 현재 공식 최소 요구 Node 24.15.0 이상.
- 고정 프레임워크: Next.js 16.3.8, React 19.3.0, Payload 3.90.2, PostgreSQL 17, TypeScript 6.0.3.
- CMS 관리자 로그인은 `/admin/login`, Payload API는 `/api/*`. 공개 최초 가입 API는 닫혀 있다. 최초 관리자 생성은 `.env.local`에 `INITIAL_ADMIN_EMAIL`, 16자 이상 `INITIAL_ADMIN_PASSWORD`를 임시 설정하고 `npm run admin:create-first`를 실행한다. 생성 후 두 변수는 제거하며, 계정/비밀번호는 저장소에 두지 않는다.
- Payload 기본 CMS 리치 텍스트는 Lexical을 사용한다. 별도 TipTap 클라이언트 패키지는 React 19 호환 버전으로 고정했으며, CMS-101에서 사용자 편집 데이터 모델과 통합 방식을 검증한다. Payload의 공식 TipTap adapter는 확인되지 않아 Payload editor를 TipTap으로 바꿨다고 가정하지 않는다.
- npm을 선택하고 `package-lock.json`을 커밋해 설치 결과를 고정한다. `npm ci`는 잠금파일과 일치하지 않으면 실패한다.
- ESLint 10 flat config와 typescript-eslint 권장 규칙을 사용한다. Next 전용 lint preset에 묶이지 않게 해 프레임워크 버전 검증을 독립시켰다.

## 로컬 시작

1. Node 24.21.0과 Docker를 설치한다.
2. `.env.example`의 `DATABASE_URL`에서 `USER:PASSWORD`를 개발 DB 계정으로 바꾸고 `.env.local`에 설정한다. 호스트는 `dev.devfor.link`, 전용 DB는 `classaction`이다. 마이그레이션을 적용할 계정에는 이 DB의 테이블/시퀀스 생성 및 데이터 쓰기 권한이 필요하다. `PAYLOAD_SECRET`은 32자 이상 난수로 설정하며 `.env.local`은 Git ignore 대상이다.
3. `npm ci`, `npm run dev`를 실행한다.
4. 최초 관리자 생성 절차를 수행한 뒤 CMS 로그인은 `http://localhost:3000/admin/login`에서 한다.

이미지 저장은 MinIO를 사용한다. 로컬 개발은 `docker compose -f compose.dev.yaml up -d minio minio-setup`으로 MinIO와 `classaction-media` 버킷을 실행한다. `.env.example`의 `MINIO_*`는 로컬 기본값이며, production은 별도 endpoint·공개 URL·버킷·앱 전용 자격 증명을 지정해야 한다. MinIO endpoint는 서버 연결용이고 공개 URL은 브라우저 다운로드용이므로 배포에서 각 주소를 구분한다.

로컬 PostgreSQL이 별도로 필요할 때는 `.env.local`의 `POSTGRES_*` 값을 채우고 `docker compose -f compose.dev.yaml --env-file .env.local up -d postgres`로 실행한다. 이때 `DATABASE_URL`은 `localhost:5432/classaction`으로 지정한다.

컬렉션 스키마 변경은 `npm run payload:migrate:create`로 마이그레이션 파일을 생성하고 코드 리뷰 후 `npm run payload:migrate`로 적용한다. 개발 중 자동 schema push는 `push: false`로 꺼 두었다. 초기 사이트 설정은 `npm run seed`로 넣으며 사건 샘플이나 관리자 계정은 만들지 않는다. 관리자는 비밀 환경 변수 설정 후 `npm run admin:create-first`로 한 번 생성한다.

현재 `origin`은 Forgejo SSH 원격으로 확인했다. Forgejo Actions runner 활성화 여부는 확인할 수 없어 workflow가 실제 원격에서 실행되는지 설정 후 검증해야 한다. CI는 test→lint→typecheck→build를 모두 통과해야 한다.

전용 DB `classaction`은 `dev.devfor.link`에서 사용한다. 현재 `.env` 설정의 `classaction` 역할에는 `public` 스키마 생성 권한이 있으며 BASE-002 마이그레이션을 적용하고 재실행까지 확인했다. `color_cms` DB는 기존 다른 Payload 앱의 데이터가 있으므로 사용하지 않는다.

현재 검증: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build` (Webpack) 통과. 격리된 로컬 `classaction_test`에서 REST 보안 통합 테스트도 통과한다. 공유 `classaction` DB에 마이그레이션 적용/재실행과 seed 2회 실행을 확인했다. 실제 공유 DB를 연결한 공개 사건/공지/FAQ/팝업/배너 API는 200, 익명 사용자/감사 API는 403을 반환했다. `npm audit --omit=dev --audit-level=high`는 high 이상 취약점 기준을 통과했지만 Payload의 `drizzle-kit` 의존 경로에 개발 서버 요청 노출 관련 esbuild moderate 경고 5건이 남는다. 감사 데이터 기준 해당 경로에 수정 버전이 없고 빌드된 앱 요청 경로에는 포함되지 않는다. 의존성 업데이트 때 다시 확인한다.

## 배포 환경 경계

- 개발 환경은 `dev.devfor.link`의 공유 PostgreSQL을 사용한다. 로컬 Compose PostgreSQL은 필요할 때만 별도 실행한다. staging/production은 개발과 분리된 DB, 계정, PAYLOAD_SECRET, object storage를 사용한다.
- `.env`, `.env.local`, 실제 secret, customer data는 Git/Plane에 올리지 않는다.
- 발주처 소유의 배포 호스트/서비스, 운영비, 계정 권한과 DNS/SSL 변경 주체가 미정이다. 따라서 현재는 로컬 실행·CI·컨테이너 빌드 기준까지 구성하며 인터넷 공개 staging URL, 실제 호스트 배포 및 공개 smoke test를 완료 처리하지 않는다.
- 실제 배포는 staging 호스트와 secret을 발주처 측에서 정하고 CI 비밀 저장소와 배포 환경을 연결한 뒤 구성한다. 통과하지 않은 CI 결과는 배포 승인 조건에서 제외한다.
- 스테이징 제공자와 계정/호스트가 정해지기 전에는 URL, 배포 workflow, 실제 공개 smoke test를 확정할 수 없다. 해당 입력이 오면 이슈의 나머지 완료 기준을 수행한다.
