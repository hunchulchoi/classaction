# Plane 공개 UI 버그 수정 (2026-10-07)

최근 QA 이슈에서 재현 가능한 공개 UI 문제를 고쳤다.

- 검색 `type=case`를 사건 검색(`lawsuit`)으로 정규화해 오래된 딥링크도 사건만 필터링한다.
- 팝업의 오늘 하루 숨김을 현재 팝업뿐 아니라 당일 대기열 전체에 적용하고, 현재 세션의 남은 큐도 즉시 닫는다. Escape 처리는 문서 키보드 이벤트로 수신하고, 본문을 조금이라도 스크롤하면 안내를 감추며 스크롤 경계를 팝업 내부에 가둔다.
- 고정 CTA를 데스크톱에서도 표시한다. 800px 이하에서는 플로팅 배너 패널을 숨기고 토글을 화면 하단에 두며, 휴대폰에서는 CTA 위에 토글을 둔다.
- sitemap canonical URL은 설정값을 우선하고, 요청의 forwarded host/protocol로 대체할 수 있다. production에서 주소를 알 수 없으면 localhost를 잘못 내보내는 대신 명확한 오류를 낸다. 로컬 개발은 기존 localhost 기본값을 유지한다.

## 검증

- `npm test`: 170 통과, 1 기존 skip
- `npm run typecheck`: 통과
- `npm run lint`: 통과

회귀 테스트는 검색 별칭, 팝업 대기열 정책, CSS 레이아웃 계약, 운영 canonical URL을 확인한다.
