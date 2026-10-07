# 리치 텍스트 에디터 코어 (CMS-101)

작성일: 2026-10-06 · 이슈: WK158838-1 [CMS-101]

## 결정

- 본문 편집은 TipTap(ProseMirror) 문서 JSON을 `contentBlocks`/`answer` JSON 필드에 저장한다. 관리자 화면은 커스텀 필드 `ContentDocField`(`@/components/fields/ContentDocField`)로 TipTap 에디터를 제공한다.
- 에디터와 공개 렌더러가 하나의 허용 스키마(`src/editor/content-schema.ts`)를 공유한다. 저장 데이터는 `beforeChange` 훅으로 매번 정제해 REST/로컬 API 경유의 임의 JSON도 허용 목록으로 정규화한다.
- 공개 렌더러 `src/components/RichContent.tsx`는 정제된 JSON을 React 요소로 직접 변환한다. HTML 문자열을 거치지 않아 이벤트 속성·스크립트·javascript 링크 주입이 구조적으로 불가능하다.

## 허용 스키마

- 노드: `paragraph`, `heading`(2–4), `bulletList`, `orderedList`, `listItem`, `blockquote`, `horizontalRule`, `codeBlock`, `text`, `hardBreak`
- 마크: `bold`, `italic`, `underline`, `strike`, `code`, `link`, `textStyle.color`, `highlight`
- 속성: `textAlign`(left/center/right/justify), `heading.level`(2–4), `orderedList.start`(1 이상 정수), `codeBlock.language`, `link.href`, `color`/`highlight.color`(#RGB·#RRGGBB·rgb()/rgba())
- 링크는 `http:`, `https:`, `mailto:`, `tel:`만 허용하고 나머지는 마크를 제거한다. 저장 데이터에는 href만 남기고 렌더러가 `target="_blank" rel="noopener noreferrer"`를 항상 강제한다. 색상 표현식·제어문자·알 수 없는 노드/마크는 버린다. 유효하지 않은 level의 heading은 paragraph로 내린다.
- 구조 규칙도 TipTap 스키마와 동일하게 강제한다: listItem은 목록 안에서만, 첫 자식은 paragraph, horizontalRule은 자식 없음, codeBlock은 마크 없는 텍스트만, 빈 텍스트·빈 목록/인용/코드블록은 제거한다.
- `beforeChange` 훅은 `type: 'doc'`인 값만 정제한다. doc이 아닌 기존 데이터는 무관한 필드 저장으로 지워지지 않게 그대로 둔다.

## 에디터 구성 (`src/components/editor/RichTextEditor.tsx`)

- StarterKit(굵게/기울임/밑줄/취소선/헤딩/목록/인용/코드/실행취소·다시실행/TrailingNode 포함) + TextAlign + TextStyle/Color + Highlight. 링크 `isAllowedUri`·`shouldAutoLink`에도 `sanitizeHref`를 적용해 붙여넣기/autolink도 같은 정책을 쓴다.
- 상시 툴바 + 선택 영역 BubbleMenu. 링크는 프롬프트 입력 후 허용 프로토콜만 적용한다. 한국어 IME와 붙여넣기 정규화는 ProseMirror 스키마가 처리한다. 폼 값이 외부에서 바뀌면(버전 복원 등) 에디터 문서도 동기화한다.
- 저장→재열기는 Payload가 JSON을 그대로 round-trip하며, 정제 결과는 실제 TipTap 스키마(`getSchema` + `node.check()`)로 검증해 에디터-렌더러 불일치를 방지한다.

## 남은 연동

- `/` 슬래시 커맨드와 소송 전용 프리셋 블록(타임라인·유출정보·비용·FAQ)은 CMS-102 이후 범위다.
- 미리보기-공개 화면 동시 렌더링은 CMS-103, 본문 인라인 이미지 삽입은 2026-10-07 미디어 업로드/보관함과 연결했다.

## 검증 상태

- `tests/content-schema.test.ts`: 허용/위험 링크 프로토콜, 미지원 노드·마크·속성 제거, heading 레벨 정규화, 정제 결과의 실제 TipTap 스키마 적합성.
- `tests/rich-content.test.ts`: 서버 렌더 출력의 구조·마크·링크 rel/target, 스크립트·이벤트 속성 미출력, 무효 입력의 빈 렌더.
- `tests/collections.test.ts`: 세 컬렉션 필드의 에디터 컴포넌트 연결과 `beforeChange` 정제.
- `npm test` 37개, typecheck, lint, build 통과. 관리자 컬렉션 화면은 dev 서버에서 200으로 컴파일·마운트 경로를 확인했다. 툴바 상호작용·한글 IME·실제 붙여넣기의 브라우저 수동 검증은 관리자 계정 생성 후 별도 확인이 필요하다.

## 2026-10-07 작성 UX 개선

사진·텍스트 중심의 기본 도구와 서식 더보기로 정리했다. image 노드는 URL·미디어 ID·대체 텍스트·캡션을 정제하고 공개 렌더러도 같은 스키마를 사용한다. 저장된 대표 사진의 메타데이터와 읽기 전용 상태를 존중한다. 구현과 검증은 [블로그 작성 CMS](CMS_AUTHORING_UX.md)를 참고한다.
