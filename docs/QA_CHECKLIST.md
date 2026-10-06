# 통합 QA 체크리스트 (QA-001)

작성일: 2026-10-06 · 이슈: WK158838-36 [QA-001]

## 자동화·실검증 완료 (2026-10-06)

| 경로 | 결과 |
|---|---|
| `/` 대시보드 | 200 — 카드·필터·페이지·CTA 바 |
| `/case/demo-coupang` | 200 — 상세+CTA 바 |
| `/case/demo-closed` | 200 — 종결 사건 CTA 폴백 |
| `/notices/demo-hearing-1` | 200 — 공지 상세 |
| `/case/nope`, 미존재 | 404 + 한국어 페이지 |
| `/search?q=쿠팡` | 200 — 사건+공지 히트, 유형 필터 |
| `/api/search` | items·hasNext |
| `/robots.txt`, `/sitemap.xml` | 200 — admin/preview 차단, 발행본만 |
| `/preview/lawsuit/7` | 익명 404 (인증 필요) |
| `/api/lawsuits/7?draft=true` | 익명 403 |
| 삭제→공개제외→복원, 부모 비공개→자식 제외 | 검색·페이지 모두 반영 |

- `npm test` 101개, typecheck, lint, build 통과 (main HEAD)

## 수동 검수 잔여 (브라우저·기기)

- [ ] 관리자 로그인 후 livePreview 패널 + 자동저장 미리보기 갱신 (CMS-103)
- [ ] 팝업: 포커스 트랩·Esc·"오늘 안 보기" 다음날 재노출·긴 본문 스크롤 안내 소멸 (UI-202)
- [ ] 배너 접기/펼치기 + CTA 겹침 (UI-203)
- [ ] 320/375/768/1440 스크린샷 + 키보드 전주행 접근 (WEB-004)
- [ ] 모바일 새창 차단 시 직접 링크 사용성 (FORM-001)
- [ ] Nori 한국어 검색 품질(띄어쓰기·복합명사) 실사건 데이터 검수 (SEARCH-001)
- [ ] 직원 UAT 시나리오(매뉴얼 docs/ADMIN_MANUAL.md 기준) 및 피드백 반영
