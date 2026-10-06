import { defaultByFields, sanitizeByFields, validateByFields, type FieldSpec } from './fields'

type Json = Record<string, unknown>

/**
 * 소송 프리셋 블록 레지스트리.
 * CMS-107~110의 상세 구현은 각 정의의 fields/sanitize/validate 계약을 그대로 사용한다.
 */

export interface BlockDefinition {
  type: string
  label: string
  version: number
  fields: FieldSpec[]
  defaultData: () => Json
  sanitizeData: (data: unknown) => Json
  validateData: (data: Json) => string[]
}

function defineBlock(type: string, label: string, fields: FieldSpec[], validateExtra?: (data: Json) => string[]): BlockDefinition {
  return {
    type,
    label,
    version: 1,
    fields,
    defaultData: () => defaultByFields(fields),
    sanitizeData: (data) => sanitizeByFields(fields, data),
    validateData: (data) => [...validateByFields(fields, data), ...(validateExtra?.(data) ?? [])],
  }
}

export const BLOCK_DEFINITIONS: BlockDefinition[] = [
  defineBlock('timeline', '사건 타임라인', [
    {
      key: 'steps',
      kind: 'groupList',
      label: '진행 단계',
      required: true,
      item: [
        { key: 'date', kind: 'text', label: '날짜 (비우면 일정 미정)' },
        { key: 'title', kind: 'text', label: '제목', required: true },
        { key: 'description', kind: 'text', label: '설명' },
      ],
    },
  ]),
  defineBlock('damageList', '유출 정보·피해 항목', [
    {
      key: 'items',
      kind: 'groupList',
      label: '피해 항목 (안내용 항목명만 입력, 실제 피해자 정보 금지)',
      required: true,
      item: [
        { key: 'name', kind: 'text', label: '항목명', required: true },
        {
          key: 'status',
          kind: 'select',
          label: '확인 상태',
          required: true,
          options: [
            { value: 'leaked', label: '유출 확인' },
            { value: 'encrypted', label: '암호화' },
          ],
        },
        { key: 'description', kind: 'text', label: '설명' },
      ],
    },
  ]),
  defineBlock('feeStructure', '비용·참여 절차 안내', [
    {
      key: 'preset',
      kind: 'select',
      label: '비용 유형',
      required: true,
      options: [
        { value: 'free', label: '참가비 0원 · 성공보수형' },
        { value: 'cost', label: '실비 참가비형' },
      ],
    },
    {
      key: 'items',
      kind: 'groupList',
      label: '비용 항목 (금액 비우면 별도 안내로 표시)',
      required: true,
      item: [
        { key: 'label', kind: 'text', label: '항목명 (착수금·참가비·성공보수·추가부담 등)', required: true },
        { key: 'amount', kind: 'text', label: '금액·비율' },
        { key: 'unit', kind: 'text', label: '단위·기준' },
        { key: 'condition', kind: 'text', label: '조건·추가 설명' },
      ],
    },
    {
      key: 'steps',
      kind: 'groupList',
      label: '참여 절차',
      item: [
        { key: 'title', kind: 'text', label: '단계명', required: true },
        { key: 'description', kind: 'text', label: '설명' },
      ],
    },
  ]),
  defineBlock('faqList', '자주 묻는 질문', [
    { key: 'heading', kind: 'text', label: '섹션 제목 (비우면 “자주 묻는 질문”)' },
  ]),
  defineBlock('notices', '사건별 공지 연동', [
    { key: 'caseNumber', kind: 'text', label: '사건번호 (예: 2026가합1234)', required: true },
  ]),
]

const definitionsByType = new Map(BLOCK_DEFINITIONS.map((def) => [def.type, def]))

export function getBlockDefinition(type: unknown): BlockDefinition {
  const def = typeof type === 'string' ? definitionsByType.get(type) : undefined
  if (!def) throw new Error(`Unknown preset block type: ${String(type)}`)
  return def
}
