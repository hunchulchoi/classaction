/**
 * TipTap 문서 → 검색용 평문 추출 (SEARCH-001).
 * 텍스트 노드만 모으고 링크 주소·블록 속성·이미지 등은 색인하지 않는다.
 */

import { BLOCK_DEFINITIONS } from '../editor/blocks/registry'

type Json = Record<string, unknown>

const walk = (node: unknown, out: string[]): void => {
  if (!node || typeof node !== 'object') return
  const n = node as Json
  if (n.type === 'text' && typeof n.text === 'string') out.push(n.text)
  if (Array.isArray(n.content)) n.content.forEach((child) => walk(child, out))
}

export function extractText(doc: unknown): string {
  const out: string[] = []
  walk(doc, out)
  return out.join(' ')
}

export const searchDocId = (type: string, id: number | string): string => `${type}-${id}`

type FieldLike = { key: string; kind: string; options?: { value: string; label: string }[]; item?: FieldLike[] }

const selectLabel = (field: FieldLike, value: string): string =>
  field.options?.find((o) => o.value === value)?.label ?? value

const textByFields = (fields: FieldLike[], data: unknown): string[] => {
  if (typeof data !== 'object' || data === null) return []
  const row = data as Json
  const out: string[] = []
  for (const field of fields) {
    const value = row[field.key]
    if ((field.kind === 'text' || field.kind === 'date') && typeof value === 'string') out.push(value)
    else if (field.kind === 'select' && typeof value === 'string' && value) out.push(selectLabel(field, value))
    else if (field.kind === 'stringList' && Array.isArray(value)) out.push(...value.filter((v): v is string => typeof v === 'string' && v.length > 0))
    else if (field.kind === 'groupList' && Array.isArray(value)) {
      for (const entry of value) out.push(...textByFields(field.item ?? [], entry))
    }
  }
  return out.filter((s) => s.trim().length > 0)
}

/** 요약 + TipTap 본문(사건·공지 contentBlocks / FAQ answer) + 공개 프리셋 데이터. */
export function extractSearchBody(
  doc: Json,
  registry: { fields: { key: string; kind: string; item?: { key: string; kind: string; options?: { value: string; label: string }[] }[] }[]; type: string }[] = BLOCK_DEFINITIONS as never,
): string {
  const parts: string[] = []
  if (typeof doc.summary === 'string') parts.push(doc.summary)
  const blocks = (doc.contentBlocks ?? doc.answer) as Json | undefined
  if (blocks) {
    const walk = (node: unknown, out: string[]): void => {
      if (!node || typeof node !== 'object') return
      const n = node as Json
      if (n.type === 'text' && typeof n.text === 'string') out.push(n.text)
      if (n.type === 'presetBlock' && registry) {
        const attrs = n.attrs as Json | undefined
        const def = registry.find((d) => d.type === attrs?.blockType)
        if (def) out.push(...textByFields(def.fields, attrs?.data))
      }
      if (Array.isArray(n.content)) n.content.forEach((child) => walk(child, out))
    }
    walk(blocks, parts)
  }
  return parts.filter((s) => s.trim().length > 0).join(' ')
}

export interface SearchDoc {
  id: string
  sourceId: number | string
  type: string
  parentLawsuitId?: number | string
  title: string
  body: string
  url: string
  recruitmentStatus?: string
  recruitmentDeadline?: string
  publishedAt?: string
  updatedAt?: string
}

const publicUrl = (type: string, doc: Record<string, unknown>, parentSlug?: string): string => {
  if (type === 'lawsuit') return `/case/${doc.slug}`
  if (type === 'notice') return `/notices/${doc.slug}`
  return `/case/${parentSlug ?? ''}#faq`
}

/**
 * 검색 문서 조립. `parent`는 부모 사건 문서(slug) — depth 0 저장 시
 * `doc.lawsuit`이 숫자 ID라서 공개 URL에 부모 slug를 별도로 넘긴다.
 */
export function toSearchDoc(
  type: 'lawsuit' | 'notice' | 'faq',
  doc: Record<string, unknown>,
  parent?: { slug?: string },
): SearchDoc {
  const question = typeof doc.question === 'string' ? doc.question : ''
  const parentSlug = parent?.slug ?? (typeof doc.lawsuit === 'object' && doc.lawsuit !== null ? (doc.lawsuit as { slug?: string }).slug : undefined)
  return {
    id: searchDocId(type, doc.id as number),
    sourceId: doc.id as number,
    type,
    parentLawsuitId: typeof doc.lawsuit === 'object' && doc.lawsuit !== null ? (doc.lawsuit as { id?: number }).id : (doc.lawsuit as number | undefined),
    title: (doc.title as string) ?? question,
    body: extractSearchBody(doc, BLOCK_DEFINITIONS),
    url: publicUrl(type, doc, parentSlug),
    recruitmentStatus: doc.recruitmentStatus as string | undefined,
    recruitmentDeadline: doc.recruitmentDeadline as string | undefined,
    publishedAt: doc.publishedAt as string | undefined,
    updatedAt: doc.updatedAt as string | undefined,
  }
}
