# 위시켓 지원 검토용 데모 관리자 계정 및 원클릭 로그인 가이드

- 작성일: 2026-10-07
- 목적: 위시켓 발주처 및 평가위원이 별도 계정 생성이나 복잡한 로그인 절차 없이 플랫폼 CMS 관리자 기능을 즉시 검토·체험할 수 있도록 지원.

## 1. 데모 관리자 계정 정보

- **이메일(ID)**: `demo@jihyanglaw.com`
- **비밀번호**: `JihyangDemo2026!`
- **권한(역할)**: `admin` (사건 등록/수정/삭제, 공지사항 관리, FAQ, 배너, 팝업, 운영설정 등 전체 관리자 권한)

## 2. 데모 로그인 방법

### 방법 1: 웹 화면 상단 헤더의 원클릭 버튼 (권장)
- 메인 홈페이지 및 모든 공개 화면 상단 헤더 우측에 `⚡ 데모 관리자 로그인` 버튼이 상시 노출됩니다.
- 버튼 클릭 시 `/api/demo-login` 엔드포인트를 통해 즉시 인증 쿠키가 발급되며 `/admin` 관리자 대시보드로 자동 이동합니다.

### 방법 2: 관리자 로그인 페이지 (`/admin/login`) 내 빠른 로그인
- 관리자 로그인 화면 진입 시, 로그인 폼 하단에 **"데모 관리자 원클릭 로그인"** 전용 안내 박스가 표시됩니다.
- 원클릭 로그인 버튼을 누르거나 안내된 ID/PW를 직접 입력하여 로그인할 수 있습니다.

### 방법 3: 직통 API 링크
- 브라우저 주소창에 `/api/demo-login`을 직접 입력하여 접속해도 즉시 관리자 세션이 수립되어 `/admin`으로 리다이렉트됩니다.

## 3. 구현 내역

1. **데모 계정 설정 및 보장 함수** (`src/config/demo-admin.ts`):
   - `ensureDemoAdmin(payload)`: 서버 기동 또는 시드 실행 시 `demo@jihyanglaw.com` 계정이 항상 `admin` 역할과 지정된 비밀번호로 존재하도록 보장.
2. **원클릭 로그인 Route Handler** (`src/app/(frontend)/api/demo-login/route.ts`, `src/config/demo-admin.ts`):
   - 계정 검증 및 Payload 세션 토큰(`payload-token`) 쿠키 발행 후 도메인/호스트 종속성(`localhost:3000` 등)을 배제한 브라우저 상대 경로(`Location: /admin`) 303 Redirect 및 HTML 폴백 반환.
3. **공개 헤더 UI 연동** (`src/components/public/SiteHeaderView.tsx`, `src/app/(frontend)/styles.css`):
   - 데모 로그인 바로가기 버튼 제공 및 반응형 모바일 스타일 지원.
4. **관리자 로그인 화면 커스텀 컴포넌트** (`src/components/admin/DemoLoginButton.tsx`, `src/payload.config.ts`):
   - `admin.components.afterLogin`에 등록되어 `/admin/login` 화면에 계정 안내 및 바로가기 버튼 표시.
