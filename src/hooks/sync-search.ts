import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { ensureSearchIndex, indexSearchDoc, deleteSearchDoc } from '../search/index'
import { toSearchDoc, searchDocId } from '../search/extract'

const typeOf = (slug: string): 'lawsuit' | 'notice' | 'faq' | undefined =>
  slug === 'lawsuits' ? 'lawsuit' : slug === 'notices' ? 'notice' : slug === 'faqs' ? 'faq' : undefined

const isPublic = (doc: { publicationStatus?: string; deletedAt?: string | null }): boolean =>
  doc.publicationStatus === 'published' && !doc.deletedAt

type SourceDoc = Record<string, unknown> & { id: number | string; publicationStatus?: string; deletedAt?: string | null; slug?: string }

const validId = (id: unknown): id is number | string =>
  (typeof id === 'number' && Number.isFinite(id)) || (typeof id === 'string' && id.length > 0)

const loadParent = async (req: Parameters<CollectionAfterChangeHook>[0]['req'], doc: SourceDoc) => {
  const parent = doc.lawsuit
  if (parent == null) return undefined
  const parentId = typeof parent === 'object' ? (parent as { id?: unknown }).id : parent
  if (!validId(parentId)) throw new Error('Invalid parent source ID')
  return await req.payload.findByID({
    collection: 'lawsuits', id: parentId, depth: 0, draft: false, trash: true, overrideAccess: true, req,
  }) as unknown as SourceDoc
}

/**
 * 색인은 공개 페이지와 같은 persisted 원본(draft:false)을 사용한다.
 * Payload draft 상태와 업무 발행 상태는 독립적이다. 자동저장 버전의 내용은
 * 사용하지 않고 같은 요청/트랜잭션으로 읽은 원본만 동기화한다.
 * 원본/부모 조회 실패는 색인 변경 없이 중단한다.
 */
export const syncSearchIndex: CollectionAfterChangeHook = async ({ doc, collection, req }) => {
  const type = typeOf(collection.slug)
  if (!type || !validId(doc.id)) return doc
  try {
    const source = await req.payload.findByID({
      collection: collection.slug, id: doc.id, depth: 0, draft: false, trash: true, overrideAccess: true, req,
    }) as unknown as SourceDoc
    if (!source || !validId(source.id)) throw new Error('Invalid persisted source document')
    const parent = type === 'lawsuit' ? undefined : await loadParent(req, source)
    const parentOk = type === 'lawsuit' || source.lawsuit == null || (parent !== undefined && isPublic(parent))
    await ensureSearchIndex()
    if (isPublic(source) && parentOk) {
      await indexSearchDoc(toSearchDoc(type, source, parent))
    } else {
      await deleteSearchDoc(searchDocId(type, source.id))
    }
    // 자식도 draft:false 저장 원본으로 평가하고 모든 페이지를 처리한다.
    if (type === 'lawsuit') {
      for (const child of ['notices', 'faqs'] as const) {
        let page = 1
        let hasNextPage: boolean
        do {
          const children = await req.payload.find({
            collection: child, where: { lawsuit: { equals: source.id } },
            depth: 0, draft: false, trash: true, limit: 200, page, overrideAccess: true, req,
          })
          for (const childDoc of children.docs as unknown as SourceDoc[]) {
            if (!validId(childDoc.id)) continue
            const childType = typeOf(child)!
            if (isPublic(source) && isPublic(childDoc)) {
              await indexSearchDoc(toSearchDoc(childType, childDoc, source))
            } else {
              await deleteSearchDoc(searchDocId(childType, childDoc.id))
            }
          }
          hasNextPage = children.hasNextPage
          page++
        } while (hasNextPage)
      }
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
