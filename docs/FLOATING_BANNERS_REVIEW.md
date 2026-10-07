# 우측 플로팅 배너 리뷰

검토일: 2026-10-07 · 대상 이슈: WK158838-8 [UI-203]

대상: `src/components/public/FloatingBanners.tsx`, `src/app/(frontend)/styles.css`, `src/banners/images.ts`, `tests/popups-banners.test.ts`. 실제 이미지 전달 경로 확인을 위해 `Overlays.tsx`도 대조했다. 구현 수정은 수행하지 않았다.

기준: `docs/reference-assets/260930_법무법인 홈페이지 구축_데모.html` 및 로컬 공고 요약 `docs/WISHKET_PROJECT_SUMMARY.md`. 공고 원문의 현재 내용은 재조회하지 않았으며, 세부 배너 규격은 제공된 프로토타입을 기준으로 판단했다.

## 수정 필요 사항

### [P2] 이미지 미등록 시 프로토타입의 플레이스홀더를 사용하지 않음

위치: `src/banners/images.ts:19-32`, 연계: `src/components/public/Overlays.tsx:58`.

프로토타입의 `bannerItemThumb`(1324-1327행)는 이미지가 없으면 `.floating-banner-item-img-ph`를 반환한다. 구현에서는 `resolveBannerImageUrl`이 CMS 이미지가 없어도 제목 매핑 또는 배열 순환으로 항상 지정 이미지 URL을 반환한다. 실제 조회 경로에서는 `FloatingBanners`의 이미지 미지정 폴백에 도달하지 않으며, CMS에서 이미지를 제거해도 다른 이미지가 표시된다. 알 수 없는 제목도 목록 순서에 따라 쿠팡/삼성/카페 이미지를 받는다.

권고: 미등록 이미지에는 `undefined`를 반환해 아이콘 폴백을 적용한다. 지정 이미지 자동 매핑을 유지하려면 프로토타입과 다른 정책임을 명시하고 요구사항 변경 근거를 기록한다. `OVERLAYS.md`의 미지정 이미지 폴백 설명과 자동 매핑 설명도 서로 모순되지 않게 정리한다.

### [P2] 오류 상태가 URL 변경 후에도 유지됨

위치: `src/components/public/FloatingBanners.tsx:13-15`.

`BannerThumb`의 `error`는 컴포넌트에 저장되고 `src` 변경 시 초기화되지 않는다. 동일한 `banner.id`를 유지한 채 실패 URL을 정상 URL로 교체하면 `<img>`가 생성되지 않아 새 이미지를 요청하지 않는다. 접었다 펼치면 하위 컴포넌트가 재마운트되어 복구되지만, props 업데이트만으로는 복구되지 않는다.

재현: `/missing.webp` 렌더 → `error` 이벤트 → 같은 ID로 `/working.webp` 렌더. 결과: 이미지 요소 없음, 플레이스홀더 유지. 접기/펼치기 후에는 `/working.webp` 이미지 요소가 생김.

권고: 실패한 URL을 저장해 현재 `src`와 같을 때만 폴백을 표시하거나, 이미지 URL 변경 시 썸네일을 재마운트한다. URL 변경 회귀 테스트를 추가한다.

### [P2] hydration 전 이미지 오류를 처리하지 못함

위치: `src/components/public/FloatingBanners.tsx:17-21`.

SSR HTML의 이미지가 클라이언트 이벤트 핸들러 연결 전에 실패하면 `onError`가 해당 이벤트를 받지 못한다. 이미 로딩을 마친 실패 이미지(`complete === true`, `naturalWidth === 0`)를 확인하는 로직이 없어, 이 경우 깨진 이미지가 남는다. 초기 SSR/CSR 상태 자체는 동일하므로 hydration mismatch와는 별개인 문제다.

재현: `renderToString` 결과를 DOM에 삽입 → 이미지에 완료된 실패 상태를 설정하고 hydration 전에 `error` 이벤트 발생 → `hydrateRoot`. 결과: recoverable hydration 오류 0건, 이미지 요소 유지, 플레이스홀더 없음.

권고: 이미지 ref와 마운트 시점 검사로 이미 완료된 이미지 실패도 처리한다. 이미지 이벤트를 수동으로 발생시킨 DOM 재현이며 실제 브라우저의 네트워크/캐시 타이밍은 별도 검증이 필요하다.

## 프로토타입 대조

- 요청된 7개 클래스 모두 구현됨.
- 데스크톱 `top:120px`, `right:0`, `z-index:40`, 토글 `26×64px`, 패널 `180px`, 이미지/폴백 높이 `70px`, 텍스트 `11.5px`/700/1.4가 일치함.
- 모바일 분기 `680px`와 패널 `140px`가 일치함. 구현은 `bottom:104px`에 safe-area 값을 추가함.
- 이미지의 `display:block`, 제목의 `word-break:keep-all`, 아이템 hover 배경 등이 추가되어 CSS 전체가 문자 그대로 동일한 것은 아님. 실제 화면 렌더와 긴 제목 줄바꿈은 이번 리뷰에서 검증하지 않음.
- 목적지 링크의 `_blank` 및 `noopener noreferrer`가 일치함. 링크 없는 항목은 프로토타입의 동작 없는 버튼 대신 div를 사용함.
- 클라이언트 DOM에서 기본 펼침 → 접힘 → 펼침과 아이콘/패널/`aria-expanded` 전환 확인. 빈 배열은 정적 렌더 결과가 빈 문자열임.

## 테스트 커버리지

실행: `node --import=tsx --test tests/popups-banners.test.ts` — 7개 통과.

현재 테스트는 정적 HTML의 클래스/문구/링크, 빈 배열, 일부 이미지 매핑을 검사한다. `renderToStaticMarkup`은 hydration과 이벤트를 실행하지 않아 위의 두 이미지 오류 회귀를 발견하지 못한다. 수정 시 다음 회귀 테스트가 필요하다.

1. 실제 토글 클릭 후 패널 유무·아이콘·`aria-expanded` 확인.
2. 이미지 로딩 오류 후 플레이스홀더 전환.
3. 동일 ID의 실패 URL → 정상 URL 교체 시 이미지 복구.
4. SSR 이미지가 hydration 전에 실패한 경우 폴백 전환 및 hydration 오류 확인.
5. 미등록/제거된 CMS 이미지가 실제 DTO 경로에서 프로토타입의 폴백에 도달하는지 확인.
6. 클래스 정규식은 접두사도 허용하므로 정확한 class token으로 검사. CSS 치수와 모바일 경계, 긴 제목은 별도의 스타일/브라우저 검증 필요.

추가 검증은 기존 설치된 happy-dom으로 격리된 임시 스크립트에서 수행했다. 프로덕션 코드와 저장소 테스트는 변경하지 않았다. 전체 빌드/타입 검사/전체 테스트는 이번 리뷰에서 실행하지 않았다.

## 기록 상태

Plane 페이지/이슈/상태 조회를 시도했으나 세 요청 모두 `Connection error: [Errno 8] nodename nor servname provided, or not known`으로 실패했다. Plane 페이지 생성, 이슈 댓글, 상태 변경은 수행되지 않았다. 연결 복구 후 본 문서를 Plane 페이지로 게시하고 UI-203 이슈에 결과를 기록해야 한다. 수정 검증 전 구현 완료 상태로 변경하지 않는다.

문서만 커밋하려고 시도했으나 `.git/index.lock` 생성이 `Operation not permitted`로 거부되어 커밋하지 못했다. 문서는 작업 트리에 저장되어 있다.
