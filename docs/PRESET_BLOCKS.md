# 소송 프리셋 블록 프레임워크 (CMS-102)

작성일: 2026-10-06 · 이슈: WK158838-2 [CMS-102]

## 결정

- 프리셋 블록은 TipTap 문서 안의 `presetBlock` 아톰 노드다. `blockType`·`blockId`(UUID)·`version`·`data` 속성을 가지며, 삽입 위치·순서·삭제·실행취소는 ProseMirror 문서 모델이 그대로 제공한다.
- 공통 계약은 선언형 필드 스펙(`src/editor/blocks/fields.ts`의 `FieldSpec`)이다. 한 정의가 저장 정제(`sanitizeByFields`), 기본값(`defaultByFields`), 검증(`validateByFields`), 에디터 폼, 공개 렌더러를 모두 이끈다.
- 알 수 없는 `blockType`은 노드를 유지하고 `data`를 비운 뒤 렌더러에서 fallback 박스를 출력한다. 스키마를 모르는 구버전 데이터가 콘텐츠를 깨지 않게 한다. 렌더러는 프로토타입 이름(constructor 등)도 fallback으로 보낸다.
- 클립보드 복사/붙여넣기는 노드 속성을 `data-block-*` 속성으로 JSON 직렬화해 data를 보존한다. blockId는 대소문자를 무시하고 중복 시 재발급한다.
- 입력 상한(텍스트 500자·태그 100자·목록 50개)은 정제 단계에서 처리 전에 먼저 자르고, 에디터 폼도 같은 상한을 UI에 반영해 조용한 잘림을 막는다.
- 저장 경로는 CMS-101과 동일: `sanitizeContentDoc`가 blockId 생성·중복 재발급·버전 보정·타입별 data 정제를 수행하고 `beforeChange` 훅이 저장 전에 실행된다.

## 블록 정의 (`src/editor/blocks/registry.ts`)

| type | 라벨 | 필수 필드 |
|---|---|---|
| `timeline` | 사건 타임라인 | steps[]: date·title 필수 |
| `damageList` | 유출 정보·피해 항목 | leaked+encrypted 합계 ≥1 |
| `feeStructure` | 비용·참여 절차 안내 | preset(free/cost), items[]: label·value 필수 |
| `faqList` | 자주 묻는 질문 | items[]: question·answer 필수 |
| `notices` | 사건별 공지 연동 | caseNumber 필수 |

필드 종류: `text`, `date`, `select`, `stringList`(태그 입력), `groupList`(행 추가·삭제·순서 이동). 길이·개수 상한은 스펙이 강제한다(텍스트 500자, 태그 100자, 목록 50개).

## 에디터 연동

- `src/editor/extensions/presetBlock.ts`: 스키마 전용 노드 정의. `presetBlockView.ts`가 React NodeView를 붙인 변형으로, `editorExtensions({ presetBlock })` 옵션으로 에디터에만 주입한다(서버/테스트 경로는 뷰 없이 같은 스키마).
- `src/components/editor/PresetBlockView.tsx`: 정의의 fields로 폼을 생성한다. 텍스트/날짜/선택/태그/그룹 행 추가·삭제·↑↓ 이동을 지원하고 `validateData` 오류를 헤더 배지와 목록으로 표시한다. `contentEditable={false}` 안에서 동작하며 노드 삭제 버튼을 둔다.
- 툴바 `+ 블록 삽입` 셀렉트로 5종 중 선택 삽입. 삽입 시 `defaultData()`와 새 UUID 부여.

## 공개 렌더러

- `src/components/blocks/PresetBlockRenderer.tsx`: `blockType`별 최소 시맨틱 렌더(타임라인 `ol`, 유출/암호화 목록, 비용 `dl`, FAQ `details/summary`, 공지 링크 자리). 미지원 타입은 `pb-unsupported` fallback.
- 상세 비주얼·인터랙션은 CMS-107~110과 WEB 계열 이슈가 이 계약 위에 구현한다. 중복 데이터 없이 레지스트리 정의를 재사용한다.

## 검증 상태

- `tests/blocks.test.ts`: 5종 계약 존재, 문자열 정제·불필요 키 제거, 필수 필드 한국어 오류, presetBlock end-to-end(순서 보존·UUID 생성·중복 ID 재발급·미지원 타입 유지·data 비움·스키마 check).
- `tests/rich-content.test.ts`: 타입별 공개 마크업과 미지원 fallback.
- `npm test` 42개, typecheck, lint, build 통과.
