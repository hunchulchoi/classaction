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
        { key: 'date', kind: 'text', label: '날짜', required: true },
        { key: 'title', kind: 'text', label: '제목', required: true },
        { key: 'description', kind: 'text', label: '설명' },
      ],
    },
  ]),
  defineBlock(
    'damageList',
    '유출 정보·피해 항목',
    [
      { key: 'leaked', kind: 'stringList', label: '유출 확인 항목', required: true },
      { key: 'encrypted', kind: 'stringList', label: '암호화 항목' },
    ],
    (data) => {
      const count = (value: unknown) => (Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.trim()).length : 0)
      return count(data.leaked) + count(data.encrypted) === 0 ? ['항목을 하나 이상 입력해야 합니다.'] : []
    },
  ),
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
      label: '안내 항목',
      required: true,
      item: [
        { key: 'label', kind: 'text', label: '항목명', required: true },
        { key: 'value', kind: 'text', label: '내용', required: true },
      ],
    },
  ]),
  defineBlock('faqList', '자주 묻는 질문', [
    {
      key: 'items',
      kind: 'groupList',
      label: '질문·답변',
      required: true,
      item: [
        { key: 'question', kind: 'text', label: '질문', required: true },
        { key: 'answer', kind: 'text', label: '답변', required: true },
      ],
    },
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
