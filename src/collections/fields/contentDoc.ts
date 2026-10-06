import type { Field } from 'payload'
import { emptyContentDoc, sanitizeContentDoc } from '../../editor/content-schema'

/**
 * TipTap 문서를 편집·저장하는 JSON 필드 공통 정의.
 * 관리자 화면은 ContentDocField 에디터를 쓰고, 저장 전에 항상 허용 스키마로 정제한다.
 */
export function contentDocField(options: { name: string; label?: string; required?: boolean }): Field {
  return {
    name: options.name,
    type: 'json',
    label: options.label ?? '본문',
    required: options.required,
    defaultValue: () => emptyContentDoc(),
    admin: {
      components: { Field: '@/components/fields/ContentDocField#ContentDocField' },
    },
    hooks: {
      beforeChange: [
        ({ value }) => {
          if (typeof value === 'object' && value !== null && (value as { type?: unknown }).type === 'doc') {
            return sanitizeContentDoc(value)
          }
          return value
        },
      ],
    },
  }
}
