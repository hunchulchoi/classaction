import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { ensureSearchIndex, indexSearchDoc, deleteSearchDoc } from '../search/index'
import { toSearchDoc, searchDocId } from '../search/extract'

const typeOf = (slug: string): 'lawsuit' | 'notice' | 'faq' | undefined =>
  slug === 'lawsuits' ? 'lawsuit' : slug === 'notices' ? 'notice' : slug === 'faqs' ? 'faq' : undefined

const isPublic = (doc: { publicationStatus?: string; deletedAt?: string | null }): boolean =>
  doc.publicationStatus === 'published' && !doc.deletedAt

const loadParent = async (req: Parameters<CollectionAfterChangeHook>[0]['req'], doc: Record<string, unknown>) => {
  const parent = doc.lawsuit
  if (parent == null) return undefined
  const parentId = typeof parent === 'object' ? (parent as { id?: number }).id : parent
  try {
    return (await req.payload.findByID({ collection: 'lawsuits', id: parentId as number, depth: 0, overrideAccess: true })) as {
      publicationStatus?: string
      deletedAt?: string | null
      slug?: string
    }
  } catch {
    return undefined
  }
}

/**
 * 색인 동기화 (SEARCH-001): 발행본+미삭제만 업서트, 그 외 전환은 제거.
 * - `doc._status === 'draft'`인 자동저장은 건너뛴다 — 기존 발행본 색인을 유지.
 * - 공지/FAQ는 부모 사건도 공개·미삭제여야 하고 부모 slug로 공개 URL을 만든다.
 * 실패는 로그만 남긴다 — 검색 응답이 항상 PostgreSQL 공개 권한을 재검증해
 * 색인 지연/실패가 공개 누출로 이어지지 않는다.
 */
export const syncSearchIndex: CollectionAfterChangeHook = async ({ doc, collection, req }) => {
  const type = typeOf(collection.slug)
  if (!type || (doc as { _status?: string })._status === 'draft') return doc
  try {
    await ensureSearchIndex()
    const parent = type === 'lawsuit' ? undefined : await loadParent(req, doc)
    const parentOk = type === 'lawsuit' ? true : parent !== undefined ? isPublic(parent) : !doc.lawsuit
    if (isPublic(doc) && parentOk) {
      await indexSearchDoc(toSearchDoc(type, doc, parent))
    } else {
      await deleteSearchDoc(searchDocId(type, doc.id))
    }
    // 부모 사건 변경 시 소속 공지/FAQ도 공개 조건을 재평가한다.
    if (type === 'lawsuit') {
      const parentPublicNow = isPublic(doc)
      for (const child of ['notices', 'faqs'] as const) {
        const children = await req.payload.find({
          collection: child,
          where: { lawsuit: { equals: doc.id } },
          depth: 0,
          limit: 200,
          overrideAccess: true,
        })
        for (const childDoc of children.docs as unknown as Record<string, unknown>[]) {
          const childType = typeOf(child)
          if (!childType) continue
          const childIsDraft = (childDoc as { _status?: string })._status === 'draft'
          const childPublic = isPublic(childDoc as { publicationStatus?: string; deletedAt?: string | null })
          if (!parentPublicNow || !childPublic) {
            // 부모 비공개/삭제이거나 자식이 비공개면 발행 기록이 있어도 제거.
            await deleteSearchDoc(searchDocId(childType, childDoc.id as number))
          } else {
            // 마지막 저장이 초안이면 발행본 내용으로 색인한다.
            const indexable = childIsDraft
              ? ((await req.payload
                  .findByID({ collection: child, id: childDoc.id as number, draft: false, overrideAccess: true })
                  .catch(() => undefined)) as unknown as Record<string, unknown> | undefined)
              : childDoc
            if (indexable && isPublic(indexable as { publicationStatus?: string; deletedAt?: string | null })) {
              await indexSearchDoc(toSearchDoc(childType, indexable, doc as { slug?: string }))
            } else {
              await deleteSearchDoc(searchDocId(childType, childDoc.id as number))
            }
          }
        }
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
