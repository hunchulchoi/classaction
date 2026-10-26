# 배포 (devfor.link)

- URL: <https://classaction.devfor.link> (Cloudflare Tunnel → Traefik + Let's Encrypt, Sablier scale-to-zero)
- 스택: Portainer `classaction` (ID 26) — **portainer2.devfor.link** 사용
- GitOps — `choihunchul/classaction` `refs/heads/main`의 `compose.yaml`

## 배포 흐름

1. `main`에 코드 push
2. `git tag vX.Y.Z && git push origin vX.Y.Z`
3. Forgejo webhook(`refs/tags/*` push) → `portainer2.devfor.link` stack webhook 호출
4. Portainer가 최신 `main`을 pull → `docker compose up`으로 이미지 리빌드·재배포
   (`forceUpdate`라 같은 커밋의 태그 재push도 리빌드됨)

태그가 가리키는 커밋이 아니라 **항상 `main` HEAD가 배포**되므로, 태그는 배포 트리거로만 사용한다.
수동 재배포는 Portainer webhook POST 또는 UI의 Redeploy로 가능.

## 컨테이너 기동 순서

1. `payload migrate` — 실패 시 최대 10회 재시도 (postgres readiness 대비)
2. `next start` (port 3000)
3. healthcheck: `GET /api/health` (shallow liveness, DB 미접근)

## Portainer 스택 환경변수

Stacks > classaction > Environment variables에서 관리. `${VAR:?}`는 필수 — 누락 시 배포 즉시 실패.

| 변수 | 필수 | 기본값 | 비고 |
|---|---|---|---|
| `PAYLOAD_SECRET` | O | — | 32자 이상 난수 |
| `DB_PASSWORD` | O | — | URL-safe 문자만 (postgres URL에 직접 삽입) |
| `S3_ACCESS_KEY_ID` | O | — | MinIO access key |
| `S3_SECRET_ACCESS_KEY` | O | — | MinIO secret key |
| `NEXT_PUBLIC_SERVER_URL` | | `https://classaction.devfor.link` | Payload serverURL |
| `DB_USER` / `DB_NAME` / `DB_PORT` | | `classaction` / `classaction` / `5432` | |
| `MINIO_ENDPOINT` | | `http://minio:9000` | 컨테이너 내부 엔드포인트 |
| `MINIO_PUBLIC_URL` | | `${S3_PUBLIC_URL}` → `https://s3.devfor.link` | 브라우저 공개 파일 URL |
| `MINIO_BUCKET` | | `${S3_BUCKET}` → `classaction` | |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | | `${S3_ACCESS_KEY_ID}` / `${S3_SECRET_ACCESS_KEY}` | |
| `S3_*` 나머지 | | us-east-1 등 | 앱은 `MINIO_*` canonical 사용 |
| `OPENSEARCH_URL` | | `http://opensearch-nori:9200` | 미설정 시 검색 비활성 |
| `OPENSEARCH_INDEX` | | `classaction` | |
| `TRAEFIK_NETWORK` / `POSTGRES_NETWORK` / `MINIO_NETWORK` / `OPENSEARCH_NETWORK` | | 외부 네트워크 이름 | |

## 파일

- `compose.yaml` — Portainer 스택. `image:` 없이 `build:`만 선언(레지스트리 미사용).
- `compose.dev.yaml` — 로컬 전용 postgres/minio (필요할 때만 `docker compose -f compose.dev.yaml up`)
- `Dockerfile` — node:24.22.1-alpine 3단계 (deps → build → run). `next build`는
  `payload.config.ts` import 시 env 검증이 필요해 빌드 전용 placeholder ARG를 쓴다.
  `.npmrc`(`legacy-peer-deps`)도 deps 스테이지에 복사해야 `npm ci`가 통과한다.

## 변경 이력

- 2026-10-07 스택 신규 배포 완료. 태그 push → 리빌드 자동화 연결.
  `output: 'standalone'`은 `next start` 미지원으로 제거.
- 2026-10-07 Cloudflare Tunnel ingress에 `classaction.devfor.link` 추가 및 DNS CNAME 연결.
  Forgejo webhook을 `portainer2.devfor.link`로 변경(웹훅 UUID 동일).
  Traefik `dynamic.yml`에 `sablier-classaction@file` 미들웨어 추가 — 신규 sablier 그룹은
  `~/workspace/conf/traefik/dynamic.yml`에 미들웨어 정의가 없으면 라우터 404 발생.

## 2026-10-26 Node.js 보안 패치

- Dockerfile의 deps/build/run 베이스를 `node:24.22.1-alpine`으로 고정했다.
- 같은 Node.js 메이저 안에서 보안 패치 버전을 적용하며, 패키지 잠금 파일은 유지한다.
- 이미지 리빌드 후 실제 컨테이너의 `node --version`과 서비스 상태를 확인한다.
- 검증: 고정 베이스의 `node --version` → `v24.22.1`; `git diff --check` 통과. 전체 앱 빌드는 배포 리빌드에서 확인한다.
