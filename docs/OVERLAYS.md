# 예약 팝업·플로팅 배너 (UI-202, UI-203)

작성일: 2026-10-06 · 이슈: WK158838-7 [UI-202], WK158838-8 [UI-203]

## 결정

### 예약 팝업 (UI-202)

- 필드 추가: `buttonLabel`·`buttonUrl`(http/https)·`isActive`(관리자)·`sortOrder`(작을수록 우선).
- `activePopupWhere(now)`: 발행+미삭제+활성+`startAt<=now<endAt`(각 선택) — **서버 시각** 기준이라 클라이언트 시계 변경과 무관.
- `PopupLayer` 클라이언트: sortOrder 대기열 순차 표시, 배경 스크롤 잠금+닫기 복원, Esc·Tab 포커스 트랩, "오늘 하루 보지 않기"는 팝업별 localStorage에 **다음 KST 자정**까지 저장(`kstMidnight`와 동일 규칙 — 서버 헬퍼 `kstHideUntil`과 동형).
- 긴 본문은 스크롤 가능 감지 시 "아래로 스크롤" 안내, 끝 도달 또는 짧은 본문은 안내 없음.
- 복수 팝업은 한 번에 하나만.

### 플로팅 배너 (UI-203)

- `activeBannerWhere`: 발행+미삭제+활성. `sortOrder` 오름차순, 개수는 SiteSettings `bannerDisplayLimit`(0이면 전체 미노출).
- `FloatingBanners` 클라이언트: 접기→"배너 N개 펼치기" pill, `aria-expanded` 제공. 링크는 `target=_blank noopener`.
- 배치는 우하단 고정 — 하단 CTA(z-40, 중앙)와 겹치지 않게 위쪽, 팝업(z-60) 아래(z-35) 우선순위.

### 공통

- `Overlays` 서버 컴포넌트가 (frontend) 레이아웃 `<body>` 끝에 Suspense로 마운트 — 모든 공개 페이지 동일 적용.
- 미리보기 페이지에도 노출된다(직원이 실제 노출 상태를 확인할 수 있음).

## 검증 상태

- `tests/popups-banners.test.ts` 4개: 필드 계약, 팝업/배너 where, KST 자정 경계(15:00 UTC 전후).
- 실검증: 발행 팝업 SSR 다이얼로그·배너 스택 렌더 확인.
- `npm test` 91개, typecheck, lint, build 통과.
- 잔여 수동 검증(브라우저): 포커스 트랩·스크롤 안내 소멸·오늘 안 보기 재노출·모바일 겹침.

## 반응형·접근성·공통 오류 (WEB-004)

- 스킵 링크("본문 바로가기")로 키보드 첫 이동 지원, `id="main-content"`를 각 페이지 `<main>`에 부여.
- 전역 `:focus-visible` 아웃라인, `prefers-reduced-motion` 시 전환/애니메이션 무력화.
- 커스텀 `not-found.tsx`(한국어 404 + 목록 복귀 링크), `(home)` 스코프 `loading.tsx`, 재시도 `error.tsx`.
- `overflow-wrap`·이미지 `max-width`로 장문·큰 이미지 가로 넘침 방지, 375px 이하 스테퍼/탭/CTA 축소.
