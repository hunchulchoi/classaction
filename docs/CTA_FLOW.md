# 외부 신청 연동·하단 고정 CTA (FORM-001, UI-201)

작성일: 2026-10-06 · 이슈: WK158838-30 [FORM-001], WK158838-6 [UI-201]

## 결정

### 외부 신청 링크 (FORM-001)

- 사건별 `applicationUrl`은 http/https만 허용(저장 검증 재사용), 신청자 개인정보는 이 사이트에 저장하지 않음을 CTA 안내 문구로 명시.
- 신청 버튼은 `target=_blank` + 새창 차단 대비 직접 링크("새 창이 열리지 않으면…")를 함께 제공.
- 마감·비공개·URL 누락·`showCTA` OFF 시 버튼 미노출(기존 `isCtaCandidate` 판정 재사용).

### 하단 고정 CTA (UI-201)

- `pickCtaCandidate(docs, now)`(`src/lawsuits/cta.ts`): `isCtaCandidate` 통과 문서를 `ctaPriority` 내림차순 → 동률은 최신 발행순. 후보 없으면 바 미노출 — 결정적.
- `CtaBar` 서버 컴포넌트: 상세는 현재 사건 우선, 불가하면 우선순위 상위 후보 폴백(정책 미정 영역, 변경 시 한 줄 조정). `mainCtaEnabled=false`면 전체 OFF, `mainCtaLabel`로 버튼 문구 제어.
- `position:fixed` + `safe-area-inset-bottom`로 가상키보드·노치 대응, 본문 하단 여백(WEB-003 푸터 72px)과 겹치지 않는다.
- 마감 즉시 비노출은 `isCtaCandidate`가 매 요청 유효 상태를 계산해 보장(캐시 없음).

## 검증 상태

- `tests/cta.test.ts`·`tests/case-view.test.ts`: 우선순위/동률/후보0, 비적격 6종 차단, 외부 안내·직접 링크 2개, CTA 숨김, 프리뷰 배너.
- 실검증: 데모 문서에 신청 URL 부여 후 홈·종결 상세에서 바 노출 확인.
- `npm test` 87개, typecheck, lint, build 통과.
- 잔여: 실제 모두싸인/카카오 채널 URL은 발주처 제공 필요.
