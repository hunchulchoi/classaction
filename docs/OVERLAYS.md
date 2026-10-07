# 예약 팝업·플로팅 배너 (UI-202, UI-203)

작성일: 2026-10-06 · 이슈: WK158838-7 [UI-202], WK158838-8 [UI-203]

## 결정

### 예약 팝업 (UI-202)

- 필드 추가: `buttonLabel`·`buttonUrl`(http/https)·`isActive`(관리자)·`sortOrder`(작을수록 우선).
- `activePopupWhere(now)`: 발행+미삭제+활성+`startAt<=now<endAt`(각 선택) — **서버 시각** 기준이라 클라이언트 시계 변경과 무관.
- `PopupLayer` 클라이언트: sortOrder 대기열 순차 표시, 배경 스크롤 잠금+닫기 복원, Esc·Tab 포커스 트랩, "오늘 하루 보지 않기"는 팝업별 localStorage에 **다음 KST 자정**까지 저장(`kstMidnight`와 동일 규칙 — 서버 헬퍼 `kstHideUntil`과 동형).
- 긴 본문은 스크롤 가능 감지 시 "아래로 스크롤" 안내, 끝 도달 또는 짧은 본문은 안내 없음.
- 복수 팝업은 한 번에 하나만.

### 플로팅 배너 (UI-203 / 데모 프로토타입 260930 일치)

- **구조 및 배치**: 데모 프로토타입(`docs/reference-assets/260930_법무법인 홈페이지 구축_데모.html`) 규격과 100% 일치.
  - 화면 우측 상단 고정: `.floating-banner` (`top: 120px; right: 0; z-index: 40;`, 모바일 폭 680px 이하: `bottom: 104px`).
  - 좌측 일체형 토글 탭: `.floating-banner-toggle` (너비 26px, 높이 64px, `border-radius: 8px 0 0 8px`, 네이비 배경). 열림 상태 시 `'›'`(접기), 접힘 상태 시 `'‹'`(열기).
  - 배너 패널: `.floating-banner-panel` (너비 180px, 모바일 140px, `border-radius: 0 0 0 12px`, 화이트 배경 및 소프트 섀도우).
- **아이템 및 이미지 표시 (`.floating-banner-item`)**:
  - 썸네일 이미지 (`.floating-banner-item-img`): 70px 높이, 8px 라운드, `object-fit: cover`.
  - 이미지 미지정/로드 오류 시 폴백: 프로토타입 표준 SVG 아이콘 플레이스홀더 (`.floating-banner-item-img-ph`).
  - 제목 텍스트: `.floating-banner-item-text` (11.5px, bold, 네이비, 줄간격 1.4).
  - 링크 이동: `destinationUrl` 존재 시 `<a>` 태그로 `target="_blank" rel="noopener noreferrer"`.
- **배너 이미지 자동 매핑 (`src/banners/images.ts`)**:
  - Payload CMS의 `image` 관계 필드(Media 문서)가 등록되어 있으면 해당 업로드 URL 최우선 적용.
  - 미등록 시 배너 제목/내용 키워드(쿠팡/개인정보, 삼성/주주합병, 네이버 카페 등)를 인식하여 `/images/banners/`의 정규 WebP 이미지로 자동 매핑.
  - 미등록 및 키워드 미매칭 시 `undefined`를 반환하여 프로토타입 표준 SVG 아이콘 플레이스홀더(`.floating-banner-item-img-ph`)가 안정적으로 노출됨.
- **클라이언트 오류 복구 및 hydration 방어 (`FloatingBanners.tsx`)**:
  - `BannerThumb`에서 `key={src}`로 URL 변경 시 컴포넌트 자동 리셋.
  - `ref` 콜백에서 `complete === true && naturalWidth === 0`을 감지하여 SSR hydration 완료 전 이미지 로드 실패도 플레이스홀더로 즉시 전환.
  - 실패한 `failedSrc`를 개별 추적하여 동일 ID에서 새 이미지 URL이 전달되면 즉시 이미지 로드를 재시도.
- **노출 개수 및 순서**:
  - `activeBannerWhere`: 발행+미삭제+활성 상태만 조회.
  - SiteSettings `bannerDisplayLimit` 적용 (기본 3개).

### 공통

- `Overlays` 서버 컴포넌트가 (frontend) 레이아웃 `<body>` 끝에 Suspense로 마운트 — 모든 공개 페이지 동일 적용.
- 미리보기 페이지에도 노출된다(직원이 실제 노출 상태를 확인할 수 있음).

## 검증 상태

- `tests/popups-banners.test.ts` 7개:
  - 팝업/배너 스키마 계약 및 조회 쿼리 스코프
  - KST 자정 경계(15:00 UTC) hide today 계산
  - `FloatingBanners` 데모 프로토타입 클래스(`.floating-banner`, `.floating-banner-toggle`, `.floating-banner-panel`, `.floating-banner-item`, `.floating-banner-item-img`, `.floating-banner-item-img-ph`, `.floating-banner-item-text`) 및 토글 아이콘 렌더링 검증
  - `resolveBannerImageUrl` CMS 미디어 우선 및 시맨틱 배너 이미지 폴백 검증
- `npm test` 143개 전체 테스트 통과 (142 통과, 1 스킵).
- `npm run typecheck` 및 `npm run build` 정상 통과.

## 반응형·접근성·공통 오류 (WEB-004)

- 스킵 링크("본문 바로가기")로 키보드 첫 이동 지원, `id="main-content"`를 각 페이지 `<main>`에 부여.
- 전역 `:focus-visible` 아웃라인, `prefers-reduced-motion` 시 전환/애니메이션 무력화.
- 커스텀 `not-found.tsx`(한국어 404 + 목록 복귀 링크), `(home)` 스코프 `loading.tsx`, 재시도 `error.tsx`.
- `overflow-wrap`·이미지 `max-width`로 장문·큰 이미지 가로 넘침 방지, 375px 이하 스테퍼/탭/CTA 축소.

## 참조 데모 팝업 내용 적용 (2026-10-07)

- 노출 중이던 `테스트 팝업` CMS 레코드의 제목·본문·CTA를 참조 HTML의 OO기업 회계분식 안내로 교체했다. 레코드의 활성 상태와 노출 기간은 유지했다.
- 본문 `## 제목` 구분을 번호가 붙은 섹션 헤더로 렌더링하고 빈 줄 문단을 보존한다. 마크업은 HTML로 삽입하지 않고 React 텍스트로 출력한다.
- URL이 비어 있으면 `buttonLabel`을 CTA로 노출하지 않고 일반 닫기 버튼만 표시한다.
- 세부 내용과 Payload 변경 검증은 [POPUP_DEMO_CONTENT.md](./POPUP_DEMO_CONTENT.md)를 참조한다.
- 프로토타입의 OO기업은 데모 예시 문구다.

2026-10-07 후속: 닫기 전용 팝업 설정 및 hydration 회귀 검증 — [Plane QA 후속 수정](PLANE_QA_FOLLOWUP_2026-10-07.md).
