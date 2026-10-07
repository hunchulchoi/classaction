import { toSearchDoc, type SearchDoc } from './extract'

type Collection = 'lawsuits' | 'notices' | 'faqs'
type SourceDoc = Record<string, unknown>
export interface ReindexSource {
  find(args: { collection: Collection; draft: false; depth: 0; overrideAccess: true; sort: 'id'; limit: number; page: number }): Promise<{ docs: SourceDoc[]; hasNextPage: boolean }>
}
export interface ReindexWriter {
  prepare(): Promise<void>
  prune(publicIds: string[]): Promise<void>
  write(doc: SearchDoc): Promise<void>
  refresh(): Promise<void>
}
const isPublic = (doc: SourceDoc): boolean => doc.publicationStatus === 'published' && !doc.deletedAt

/** Read every original first, then replace the three managed search types. Never writes to Payload. */
export async function reindexSearch(source: ReindexSource, writer: ReindexWriter, pageSize = 200): Promise<{ indexed: number; skipped: number }> {
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new Error('Invalid page size')
  const rows = new Map<Collection, SourceDoc[]>()
  for (const collection of ['lawsuits', 'notices', 'faqs'] as const) {
    const docs: SourceDoc[] = []
    for (let page = 1; ; page++) {
      const result = await source.find({ collection, draft: false, depth: 0, overrideAccess: true, sort: 'id', limit: pageSize, page })
      docs.push(...result.docs)
      if (!result.hasNextPage) break
      if (!result.docs.length) throw new Error('Invalid source pagination')
    }
    rows.set(collection, docs)
  }
  const parents = new Map(rows.get('lawsuits')!.filter(isPublic).map((doc) => [doc.id, doc]))
  const documents: SearchDoc[] = []
  let skipped = 0
  for (const [collection, docs] of rows) {
    const type = collection === 'lawsuits' ? 'lawsuit' : collection === 'notices' ? 'notice' : 'faq'
    for (const doc of docs) {
      const relation = doc.lawsuit
      const parentId = typeof relation === 'object' && relation !== null ? (relation as SourceDoc).id : relation
      const parent = parents.get(parentId)
      if (!isPublic(doc) || (type !== 'lawsuit' && relation != null && !parent)) {
        skipped++
        continue
      }
      documents.push(toSearchDoc(type, doc, parent as { slug?: string } | undefined))
    }
  }
  await writer.prepare()
  for (const doc of documents) await writer.write(doc)
  await writer.prune(documents.map((doc) => doc.id))
  await writer.refresh()
  return { indexed: documents.length, skipped }
}
