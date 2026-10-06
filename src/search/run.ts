import type { Payload } from 'payload'
import { ensureSearchIndex, searchDocs, type SearchHit } from './index'
import type { SearchDoc } from './extract'
import type { SearchParams } from './query'
import { searchRequest } from './query'

export interface SearchResultItem {
  id: string
  type: string
  title: string
  summary: string
  url: string
  publishedAt?: string
}

const collectionOf = (type: string) => (type === 'lawsuit' ? 'lawsuits' : type === 'notice' ? 'notices' : 'faqs')

/** 히트의 원본이 지금도 공개 가능한지 PostgreSQL에서 재검증한다. */
async function revalidate(payload: Payload, hits: SearchHit<SearchDoc>[]): Promise<Set<string>> {
  const ok = new Set<string>()
  const byType = new Map<string, number[]>()
  for (const hit of hits) {
    const src = hit._source
    const list = byType.get(src.type) ?? []
    list.push(src.sourceId as number)
    byType.set(src.type, list)
  }
  const publicLawsuitIds = new Set<number>()
  for (const [type, ids] of byType) {
    if (!ids.length) continue
    const res = await payload.find({
      collection: collectionOf(type) as 'lawsuits',
      where: { and: [{ id: { in: ids } }, { publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }] },
      depth: 0,
      limit: ids.length,
      overrideAccess: true,
    })
    for (const doc of res.docs) {
      if (type === 'lawsuit') publicLawsuitIds.add(doc.id as number)
      for (const hit of hits) {
        if (hit._source.type === type && hit._source.sourceId === doc.id) {
          if (type === 'lawsuit') {
            ok.add(hit._id)
          } else {
            // 부모 사건이 있는 공지/FAQ는 부모 공개 여부도 확인
            const relation = (doc as { lawsuit?: unknown }).lawsuit
            const parentId = typeof relation === 'object' && relation !== null ? (relation as { id?: number }).id : (relation as number | undefined)
            if (parentId == null) ok.add(hit._id)
            else {
              const parent = await payload.findByID({ collection: 'lawsuits', id: parentId, depth: 0, overrideAccess: true }).catch(() => undefined)
              if (parent && (parent as { publicationStatus?: string; deletedAt?: string | null }).publicationStatus === 'published' && !(parent as { deletedAt?: string | null }).deletedAt) {
                ok.add(hit._id)
              }
            }
          }
        }
      }
    }
  }
  return ok
}

const snippet = (body: string): string => {
  const clean = body.replace(/\s+/g, ' ').trim()
  return clean.length > 120 ? `${clean.slice(0, 120)}…` : clean
}

/**
 * 검색 실행: OpenSearch 후보 → PostgreSQL 공개 권한 재검증 → 응답.
 * 재검증된 히트만 반환하며, 다음 페이지는 size+1 관측으로 판정한다.
 */
export async function runSearch(payload: Payload, params: SearchParams): Promise<{ items: SearchResultItem[]; hasNext: boolean } | undefined> {
  await ensureSearchIndex()
  const { query, sort, from, size } = searchRequest(params)
  const found = await searchDocs({ query, sort, from, size })
  if (!found) return undefined

  const hits = found.hits
  const ok = await revalidate(payload, hits)
  // 재검증 통과분만 페이지에 싣고, 다음 페이지는 검증된 잔여로 판정한다.
  const validated = hits.filter((hit) => ok.has(hit._id))
  const items = validated
    .slice(0, params.size)
    .map((hit) => ({
      id: hit._id,
      type: hit._source.type,
      title: hit._source.title,
      summary: snippet(hit._source.body),
      url: hit._source.url,
      publishedAt: hit._source.publishedAt,
    }))
  return { items, hasNext: validated.length > params.size }
}
