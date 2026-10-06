import type { Payload } from 'payload'
import { publicNoticesWhere, toNoticeItem } from '../notices/queries'

/** 상세·미리보기가 공유하는 연관 목록 조회. 공지/FAQ는 발행분만 포함한다. */
export async function loadCaseContext(payload: Payload, lawsuitId: number | string, now: Date) {
  const noticeDocs = await payload.find({
    collection: 'notices',
    where: publicNoticesWhere(lawsuitId),
    sort: '-publishedAt',
    depth: 0,
    limit: 50,
    overrideAccess: true,
  })
  const faqDocs = await payload.find({
    collection: 'faqs',
    where: {
      and: [{ lawsuit: { equals: lawsuitId } }, { publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }],
    },
    sort: 'sortOrder',
    depth: 0,
    limit: 50,
    overrideAccess: true,
  })
  return {
    noticeItems: noticeDocs.docs.map((n) => toNoticeItem(n, now)),
    faqItems: faqDocs.docs.map((f) => ({ question: f.question as string, answer: f.answer })),
  }
}
