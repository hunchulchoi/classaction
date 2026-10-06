import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { ensureSearchIndex, indexSearchDoc, deleteSearchDoc } from '../search/index'
import { toSearchDoc, searchDocId } from '../search/extract'

const typeOf = (slug: string): 'lawsuit' | 'notice' | 'faq' | undefined =>
  slug === 'lawsuits' ? 'lawsuit' : slug === 'notices' ? 'notice' : slug === 'faqs' ? 'faq' : undefined

const isPublic = (doc: { publicationStatus?: string; deletedAt?: string | null }): boolean =>
  doc.publicationStatus === 'published' && !doc.deletedAt

const parentVisible = async (req: Parameters<CollectionAfterChangeHook>[0]['req'], doc: Record<string, unknown>): Promise<boolean> => {
  const parent = doc.lawsuit
  if (parent == null) return true
  const parentId = typeof parent === 'object' ? (parent as { id?: number }).id : parent
  try {
    const found = await req.payload.findByID({ collection: 'lawsuits', id: parentId as number, depth: 0, overrideAccess: true })
    return isPublic(found as { publicationStatus?: string; deletedAt?: string | null })
  } catch {
    return false
  }
}

/**
 * 색인 동기화 (SEARCH-001): 발행+미삭제만 업서트, 그 외 전환은 제거.
 * 공지/FAQ는 부모 사건도 공개·미삭제여야 색인된다.
 * 실패는 로그만 남긴다 — 검색 응답이 항상 PostgreSQL 공개 권한을 재검증해
 * 색인 지연/실패가 공개 누출로 이어지지 않는다.
 */
export const syncSearchIndex: CollectionAfterChangeHook = async ({ doc, collection, req }) => {
  const type = typeOf(collection.slug)
  if (!type) return doc
  try {
    await ensureSearchIndex()
    if (isPublic(doc) && (await parentVisible(req, doc))) {
      await indexSearchDoc(toSearchDoc(type, doc))
    } else {
      await deleteSearchDoc(searchDocId(type, doc.id))
    }
  } catch (err) {
    console.error(`[search] index sync failed for ${collection.slug}/${doc.id}:`, (err as Error).message)
  }
  return doc
}

export const removeSearchDoc: CollectionAfterDeleteHook = async ({ doc, collection }) => {
  const type = typeOf(collection.slug)
  if (!type || !doc) return doc
  try {
    await deleteSearchDoc(searchDocId(type, doc.id))
  } catch (err) {
    console.error(`[search] delete failed for ${collection.slug}/${doc.id}:`, (err as Error).message)
  }
  return doc
}
