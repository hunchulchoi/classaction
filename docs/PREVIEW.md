# 사건 미리보기 (CMS-103)

작성일: 2026-10-06 · 이슈: WK158838-3 [CMS-103]

## 결정

- 공개 상세와 미리보기는 `src/components/public/CaseView.tsx` 하나를 공유한다 — 히어로·탭·안내/공지/FAQ 섹션·RichContent 컨텍스트 주입이 모두 동일 경로.
- 연관 조회도 `src/lawsuits/detail.ts`의 `loadCaseContext`로 공유(공지·FAQ는 발행분만).
- 미리보기 URL `/preview/lawsuit/[id]`는 `payload.auth(headers)`로 로그인 직원만 통과. 비인증·미존재·삭제 문서는 전부 404로 정보 노출을 차단. `noindex,nofollow`.
- 초안 본문은 `payload.findByID({draft:true})`로 읽어 저장된 최신 초안 버전을 본다. autosave(1초)와 조합해 편집 내용이 거의 실시간으로 반영된다.
- 관리자 편집 화면은 `admin.livePreview`(모바일 375px/데스크톱 1440px 브레이크포인트)로 폭 전환 미리보기를 제공하고, "편집 화면으로 돌아가기" 링크가 포커스를 돌려준다.
- 미리보기에서는 신청 CTA를 숨기고 상단에 미리보기 배너를 표시한다(실수로 신청 동선을 타지 않게).
- 부모/opener의 동일 origin 저장 알림(`payload-document-event`)으로 최신 저장 버전을 다시 렌더한다. 배너는 저장된 콘텐츠 안내이며 저장 여부와 무관한 경고를 표시하지 않는다.

## 검증 상태

- `next start` 실검증: 비인증 `/preview/lawsuit/7` → 404, 공개 상세는 정상 200.
- `npm test` 81개, typecheck, lint, build 통과.
- 잔여 수동 검증(관리자 세션 필요): livePreview 패널 폭 전환, 초안 저장 후 프레임 갱신, 편집 복귀.

2026-10-07 재확인 및 수정: [저장된 사건 미리보기 갱신](PREVIEW_REFRESH.md). 로컬 Chromium에서 편집기 iframe의 저장 이벤트가 서버 조회를 다시 발생시키는 것을 검증했다. 운영 배포 후 실제 자동저장 QA는 별도로 확인한다.
