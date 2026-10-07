# 참조 데모 디자인 복원 및 브랜드 자산

작성일: 2026-10-07

## 기준과 변경

기준 파일: `docs/reference-assets/260930_법무법인 홈페이지 구축_데모.html`. 기존 공개 화면의 별도 대형 제목/드롭다운 필터/카드 전체폭 이미지를 데모의 구조로 복원했다.

- 공통 헤더: 네이비 연락처 바 → 법인 로고와 포털 이름 → 집단소송/공지사항/법인 사이트/관리자 메뉴. 연락처는 SiteSettings 값을 사용한다.
- 메인: max-width 1280px, 좌우 48px·상단 40px 여백, 모집중 사건의 38% 이미지 배너, 26px 목록 제목, 상태별 pill 필터, 패딩 22px의 카드. 카드 순서는 배지 → 130px 이미지 → 제목/요약 → 접수기간 → 연결 스테퍼 → 3개 테두리 퀵링크다.
- 상세: 배지 → 200px 이미지 → 22px 제목 → 접수기간 → 큰 스테퍼. 36px 패딩의 흰 패널과 3개 사각 탭. `#info/#notices/#faq` URL은 유지하며 CSS :target/:has로 선택 패널을 표시한다. 미리보기와 실제 공개 화면은 템플릿을 공유한다.
- 공지 목록 `/notices`: 말머리 GET 필터, 공개 공지 행·사건 출처·게시일·N 배지·페이지 이동. 공지와 부모 사건 모두 공개·미삭제 조건을 SQL에서 적용하고, 관계를 재확인한다.
- 모바일 680px 이하: 좌우 18px, 배너 이미지 160px와 세로 배치, 카드 1열. 중간 폭은 카드 2열로 가독성을 유지한다.
- 본문·신청 링크·공개 정책·법인 고지 기능 유지. 배너에 전달하는 DTO는 id/title/slug/summary/categoryLabel와 이미지 url/alt만 포함한다. 담당자·감사 사유 등 내부 필드는 직렬화하지 않는다.
- 이미지 오류 상태는 URL별로 관리해 다른 배너 이미지로 바꾸면 복구된다.

## 공식 로고와 파비콘

사용자가 지정한 원본: https://www.jihyanglaw.com/wp-content/uploads/2019/11/jihyanglawlogo.png

- `public/images/brand/jihyanglaw-logo.png`: 원본 PNG 200×51, 헤더에서 비율 유지.
- `public/favicon.ico`: 로고 심벌에서 16/32/48px 아이콘 생성.
- `public/icon.png`: 투명 64×64.
- `public/apple-touch-icon.png`: 흰 배경 180×180.
- frontend metadata에서 아이콘 경로 지정. 원본을 변경하지 않고 심벌을 추출·리사이즈했다.

## 생성 이미지

내장 `image_gen` 사용. 생성 후 프로젝트에 1200×800 WebP로 저장했다. 등록된 대표 이미지가 우선하며, 미등록 사건은 개인정보→privacy, 주주대표소송→shareholders, 그 외→investment 이미지로 채운다. 사실 증거사진으로 사용하지 않는 주제별 설명 이미지다.

| 경로 | 용도 |
| --- | --- |
| `public/images/cases/privacy.webp` | 개인정보 보호: 자물쇠와 스마트폰 |
| `public/images/cases/shareholders.webp` | 주주대표소송: 유리 외벽 건물 |
| `public/images/cases/investment.webp` | 투자 자료 검토: 보고서와 펜 |

### 생성 프롬프트

#### privacy

```text
Use case: stylized-concept
Asset type: wide representative photograph-style image for a Korean law firm class-action case card and featured banner.
Primary request: a refined conceptual editorial still life about personal data protection. A frosted translucent glass padlock stands beside a dark navy smartphone face-down, with subtle translucent data tiles on a pale ice-blue studio surface.
Style/medium: photorealistic studio product photography, restrained and credible, soft matte materials and glass.
Composition/framing: landscape 3:2, subjects grouped in the central 60 percent so the image works cropped to a wide card or square hero; generous clean margins.
Lighting/mood: soft daylight from upper left, quiet professional mood, realistic subtle shadows.
Color palette: navy #16232E, ice blue #EAF6FC, a little cyan #1D8FC4, off-white.
Constraints: no text, no logos, no numbers, no watermark, no recognizable brand, no people, no hacker imagery, no dramatic neon or scary atmosphere.
```

#### shareholders

```text
Use case: photorealistic-natural
Asset type: wide representative image for a Korean law firm shareholder derivative class-action case card.
Primary request: architectural editorial photograph of an elegant contemporary Korean corporate office tower facade, precise glass and metal grid, reflected pale blue morning sky, viewed from a modest upward angle. Architecture communicates corporate responsibility and transparency.
Style/medium: realistic architectural photography, refined editorial treatment, subtle texture and sharp clean lines.
Composition/framing: landscape 3:2, balanced building facade occupying center, suitable cropped to a horizontal card or square banner.
Lighting/mood: soft bright overcast morning, restrained and trustworthy.
Color palette: desaturated navy, slate blue, ice blue and silver-white.
Constraints: no text, no logos, no recognizable company, no watermark, no people, no exaggerated futuristic architecture.
```

#### investment

```text
Use case: photorealistic-natural
Asset type: wide representative image for a Korean law firm investment loss class-action case card.
Primary request: refined editorial still life of an unbranded financial report with abstract blue chart lines and no readable lettering, a simple silver pen and a clear glass paperweight, on a pale cool-blue desktop. Visual metaphor for reviewing investor rights and financial disclosure.
Style/medium: photorealistic professional studio photography, tactile paper and brushed metal, tasteful understated aesthetic.
Composition/framing: landscape 3:2, three-quarter overhead view, subjects in central 60 percent, crop-safe clean margins.
Lighting/mood: diffuse natural daylight, quiet and credible.
Color palette: cool off-white, navy #16232E, muted blue #1D8FC4, silver.
Constraints: no readable text, no numbers, no logos, no watermark, no people, no stacks of coins, no currency, no trading screens, no neon.
```

## 검증

- TDD: 카드 순서·필터 URL·스테퍼·상세 구조·배너·로고·아이콘·DTO·공지 목록의 실패 테스트를 먼저 확인한 뒤 구현.
- 전체 단위 테스트: 124 통과, DB 통합 테스트 1개는 기본 실행에서 skip.
- 독립 브라우저 회귀: 404 이미지 → URL 변경 → 정상 이미지 표시. 수정 전 실패, 수정 후 통과.
- 에이전트 검수: 공고/참조 일치·공개 정책·테스트 검토. DTO 필드 제한과 이미지 오류 복구 지적 반영.
- 병행 작성된 시드 문서가 Payload JSON 타입에 맞지 않아 전체 빌드가 실패한 문제도 수정했다. SeedContentDoc에 JSON 객체 인덱스 시그니처를 추가하고 타입 계약 테스트를 먼저 확인했다. 문서 내용과 실제 DB 데이터는 변경하지 않는다.


- 실제 DB 검증: `/`, `/notices`, `/case/demo-coupang`, 상태 필터, favicon/icon PNG 모두 HTTP 200. 데스크톱 1440px·모바일 375px 가로 넘침 없음. 공식 로고와 생성 이미지 모두 로드 확인.

- 최종 프로젝트 전체 `npm run typecheck`, `npm run lint`, `npm run build` 통과. 시드 테스트의 미사용 import도 제거했다.
- 데모 위젯 기준으로 데스크톱 배너를 우측 상단 180px 패널로, 모바일 신청 CTA를 화면 하단 전체폭 바로 맞췄다.

## 릴리스 v0.1.1

- 기존 `v0.1.0` 이후 참조 디자인·생성 이미지·공식 로고·파비콘 변경을 포함하는 후속 릴리스다.
- 원격 main의 배포 Dockerfile·Portainer 스택·health API·운영 문서 변경을 병합해 함께 보존한다.
- 릴리스는 커밋된 변경만 포함하며, 다른 작업에서 작성 중인 미커밋 관리자/디자인 변경은 포함하지 않는다.

## 헤더와 본문 기준선 보정

헤더도 본문과 동일한 최대 1280px 컨테이너와 좌우 여백을 사용하도록 변경했다. [헤더 정렬 검증](HEADER_ALIGNMENT.md)에 원인·변경과 320~1920px 검증 결과를 기록했다.
