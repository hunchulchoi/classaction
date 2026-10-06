/**
 * TipTap 문서 → 검색용 평문 추출 (SEARCH-001).
 * 텍스트 노드만 모으고 링크 주소·블록 속성·이미지 등은 색인하지 않는다.
 */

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

const publicUrl = (type: string, doc: Record<string, unknown>): string => {
  if (type === 'lawsuit') return `/case/${doc.slug}`
  if (type === 'notice') return `/notices/${doc.slug}`
  return `/case/${(doc.lawsuit as { slug?: string })?.slug ?? ''}#faq`
}

export function toSearchDoc(type: 'lawsuit' | 'notice' | 'faq', doc: Record<string, unknown>): SearchDoc {
  const question = typeof doc.question === 'string' ? doc.question : ''
  return {
    id: searchDocId(type, doc.id as number),
    sourceId: doc.id as number,
    type,
    parentLawsuitId: typeof doc.lawsuit === 'object' && doc.lawsuit !== null ? (doc.lawsuit as { id?: number }).id : (doc.lawsuit as number | undefined),
    title: (doc.title as string) ?? question,
    body: extractText(doc.contentBlocks ?? doc.answer),
    url: publicUrl(type, doc),
    recruitmentStatus: doc.recruitmentStatus as string | undefined,
    recruitmentDeadline: doc.recruitmentDeadline as string | undefined,
    publishedAt: doc.publishedAt as string | undefined,
    updatedAt: doc.updatedAt as string | undefined,
  }
}
