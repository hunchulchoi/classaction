type Json = Record<string, unknown>

/**
 * 프리셋 블록 필드 스펙.
 * sanitizeData/validateData/에디터 폼/공개 렌더러가 모두 이 선언을 공유한다.
 */

export type GroupItemSpec =
  | { key: string; kind: 'text' | 'date'; label: string; required?: boolean }
  | { key: string; kind: 'select'; label: string; required?: boolean; options: { value: string; label: string }[] }

export type FieldSpec =
  | { key: string; kind: 'text' | 'date'; label: string; required?: boolean }
  | { key: string; kind: 'select'; label: string; required?: boolean; options: { value: string; label: string }[] }
  | { key: string; kind: 'stringList'; label: string; required?: boolean }
  | { key: string; kind: 'groupList'; label: string; required?: boolean; item: GroupItemSpec[] }

const MAX_TEXT = 500
const MAX_ITEMS = 50

export const MAX_FIELD_TEXT = MAX_TEXT
export const MAX_LIST_ITEMS = MAX_ITEMS

export function cleanText(value: unknown, max = MAX_TEXT): string {
  return typeof value === 'string' ? value.slice(0, max + 8).replace(/\p{Cc}/gu, '').trim().slice(0, max) : ''
}

function sanitizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .slice(0, MAX_ITEMS)
    .map((item) => cleanText(item, 100))
    .filter((item) => item.length > 0)
}

function sanitizeGroupList(value: unknown, item: GroupItemSpec[]): Json[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, MAX_ITEMS).map((entry) => {
    const row: Json = {}
    const source = typeof entry === 'object' && entry !== null ? (entry as Json) : {}
    for (const field of item) {
      if (field.kind === 'select') {
        row[field.key] = field.options.some((option) => option.value === source[field.key]) ? source[field.key] : ''
      } else {
        row[field.key] = cleanText(source[field.key], field.kind === 'date' ? 40 : MAX_TEXT)
      }
    }
    return row
  })
}

export function sanitizeByFields(fields: FieldSpec[], data: unknown): Json {
  const input = typeof data === 'object' && data !== null ? (data as Json) : {}
  const out: Json = {}
  for (const field of fields) {
    const value = input[field.key]
    switch (field.kind) {
      case 'text':
      case 'date':
        out[field.key] = cleanText(value, field.kind === 'date' ? 40 : MAX_TEXT)
        break
      case 'select':
        out[field.key] = field.options.some((option) => option.value === value) ? (value as string) : ''
        break
      case 'stringList':
        out[field.key] = sanitizeStringList(value)
        break
      case 'groupList':
        out[field.key] = sanitizeGroupList(value, field.item)
        break
    }
  }
  return out
}

export function defaultByFields(fields: FieldSpec[]): Json {
  const out: Json = {}
  for (const field of fields) {
    switch (field.kind) {
      case 'text':
      case 'date':
        out[field.key] = ''
        break
      case 'select':
        out[field.key] = field.options[0]?.value ?? ''
        break
      case 'stringList':
        out[field.key] = []
        break
      case 'groupList':
        out[field.key] = [Object.fromEntries(field.item.map((sub) => [sub.key, sub.kind === 'select' ? (sub.options[0]?.value ?? '') : '']))]
        break
    }
  }
  return out
}

export function validateByFields(fields: FieldSpec[], data: Json): string[] {
  const errors: string[] = []
  for (const field of fields) {
    const value = data[field.key]
    switch (field.kind) {
      case 'text':
      case 'date':
        if (field.required && (typeof value !== 'string' || !value.trim())) {
          errors.push(`${field.label}을(를) 입력해야 합니다.`)
        }
        break
      case 'select':
        if (field.required && !field.options.some((option) => option.value === value)) {
          errors.push(`${field.label}을(를) 선택해야 합니다.`)
        }
        break
      case 'stringList':
        if (field.required && (!Array.isArray(value) || !value.some((item) => typeof item === 'string' && item.trim()))) {
          errors.push(`${field.label}을(를) 하나 이상 입력해야 합니다.`)
        }
        break
      case 'groupList': {
        const items = Array.isArray(value) ? value : []
        const rows = items.filter((row): row is Json => typeof row === 'object' && row !== null)
        if (field.required && !rows.length) {
          errors.push(`${field.label}을(를) 하나 이상 추가해야 합니다.`)
          break
        }
        if (rows.length !== items.length) {
          errors.push(`${field.label}에 잘못된 항목이 있습니다.`)
        }
        rows.forEach((row, index) => {
          for (const sub of field.item) {
            if (!sub.required) continue
            if (sub.kind === 'select') {
              if (!sub.options.some((option) => option.value === row[sub.key])) {
                errors.push(`${index + 1}번째 항목의 ${sub.label}을(를) 선택해야 합니다.`)
              }
            } else if (typeof row[sub.key] !== 'string' || !(row[sub.key] as string).trim()) {
              errors.push(`${index + 1}번째 항목의 ${sub.label}을(를) 입력해야 합니다.`)
            }
          }
        })
        break
      }
    }
  }
  return errors
}
