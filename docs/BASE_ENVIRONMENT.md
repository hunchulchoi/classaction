# 개발 환경 및 CI 기준

- 저장소: Forgejo (`origin` remote). CI workflow는 `.forgejo/workflows/ci.yml`에 둔다.
- Runtime: Node 24.21.0; Payload 현재 공식 최소 요구 Node 24.15.0 이상.
- 고정 프레임워크: Next.js 16.3.8, React 19.3.0, Payload 3.90.2, PostgreSQL 17, TypeScript 6.0.3.
- CMS 관리자 기본 로그인은 `/admin/login`, Payload API는 `/api/*`. 관리자 계정은 최초 접속 후 발주처가 등록하고 seed 계정/비밀번호는 저장소에 두지 않는다.
- Payload 기본 CMS 리치 텍스트는 Lexical을 사용한다. 별도 TipTap 클라이언트 패키지는 React 19 호환 버전으로 고정했으며, CMS-101에서 사용자 편집 데이터 모델과 통합 방식을 검증한다. Payload의 공식 TipTap adapter는 확인되지 않아 Payload editor를 TipTap으로 바꿨다고 가정하지 않는다.
- npm을 선택하고 `package-lock.json`을 커밋해 설치 결과를 고정한다. `npm ci`는 잠금파일과 일치하지 않으면 실패한다.
- ESLint 10 flat config와 typescript-eslint 권장 규칙을 사용한다. Next 전용 lint preset에 묶이지 않게 해 프레임워크 버전 검증을 독립시켰다.

## 로컬 시작

1. Node 24.21.0과 Docker를 설치한다.
2. `.env.example`의 `DATABASE_URL`에 개발 DB 계정/DB 이름을 채우고 `.env.local`에 설정한다. DB 호스트는 `dev.devfor.link`를 사용한다. `PAYLOAD_SECRET`은 32자 이상 난수로 설정하며 `.env.local`은 Git ignore 대상이다.
3. `npm ci`, `npm run dev`를 실행한다.
4. 공개 시작 화면은 `http://localhost:3000`, CMS 첫 관리자 등록/로그인은 `http://localhost:3000/admin`에서 한다.

로컬 PostgreSQL이 별도로 필요할 때만 `docker compose --env-file .env.local up -d postgres`로 실행하고 `DATABASE_URL`을 `localhost:5432`로 바꾼다. 기본 개발 연결은 공유 개발 DB를 가리킨다.

현재 `origin`은 Forgejo SSH 원격으로 확인했다. Forgejo Actions runner 활성화 여부는 확인할 수 없어 workflow가 실제 원격에서 실행되는지 설정 후 검증해야 한다. CI는 test→lint→typecheck→build를 모두 통과해야 한다.

현재 검증: `npm run test` (4개 통과), `npm run lint`, `npm run typecheck`, `npm run build` (Webpack) 통과. `dev.devfor.link` DNS 및 TCP 5432 연결을 확인했고 read-only `SELECT 1` 쿼리가 성공했다. `npm audit --omit=dev --audit-level=high`는 high 이상 취약점 기준을 통과했지만 Payload의 `drizzle-kit` 의존 경로에 개발 서버 요청 노출 관련 esbuild moderate 경고 5건이 남는다. 감사 데이터 기준 해당 경로에 수정 버전이 없고 빌드된 앱 요청 경로에는 포함되지 않는다. 의존성 업데이트 때 다시 확인한다.

## 배포 환경 경계

- 개발 환경은 `dev.devfor.link`의 공유 PostgreSQL을 사용한다. 로컬 Compose PostgreSQL은 필요할 때만 별도 실행한다. staging/production은 개발과 분리된 DB, 계정, PAYLOAD_SECRET, object storage를 사용한다.
- `.env`, `.env.local`, 실제 secret, customer data는 Git/Plane에 올리지 않는다.
- 발주처 소유의 배포 호스트/서비스, 운영비, 계정 권한과 DNS/SSL 변경 주체가 미정이다. 따라서 현재는 로컬 실행·CI·컨테이너 빌드 기준까지 구성하며 인터넷 공개 staging URL, 실제 호스트 배포 및 공개 smoke test를 완료 처리하지 않는다.
- 실제 배포는 staging 호스트와 secret을 발주처 측에서 정하고 CI 비밀 저장소와 배포 환경을 연결한 뒤 구성한다. 통과하지 않은 CI 결과는 배포 승인 조건에서 제외한다.
- 스테이징 제공자와 계정/호스트가 정해지기 전에는 URL, 배포 workflow, 실제 공개 smoke test를 확정할 수 없다. 해당 입력이 오면 이슈의 나머지 완료 기준을 수행한다.
