import type { Payload, Where } from 'payload'
import { isNewNotice } from './queries'

export const NOTICE_BOARD_PAGE_SIZE = 10

export interface NoticeBoardFilters {
  caseNumber?: string
  page: number
}

export interface NoticeBoardItem {
  title: string
  slug: string
  caseNumber?: string
  publishedAt?: string
  lawsuitTitle: string
  category?: string
  isNew: boolean
}

interface BoardNoticeDoc {
  title?: string
  slug?: string
  caseNumber?: string | null
  publishedAt?: string | null
  publicationStatus?: string
  deletedAt?: string | null
  lawsuit?: number | string | {
    title?: string
    category?: string
    publicationStatus?: string
    deletedAt?: string | null
  } | null
}

export function parseNoticeBoardFilters(params: Record<string, string | string[] | undefined>): NoticeBoardFilters {
  const caseNumber = typeof params.caseNumber === 'string' && params.caseNumber.length <= 128
    ? params.caseNumber || undefined : undefined
  const candidate = typeof params.page === 'string' ? Number(params.page) : 1
  return { caseNumber, page: Number.isSafeInteger(candidate) && candidate > 0 ? candidate : 1 }
}

/** Parent publication is part of the DB query so hidden cases cannot leak into counts or filter options. */
export function publicNoticeBoardWhere(caseNumber?: string): Where {
  const and: Where[] = [
    { publicationStatus: { equals: 'published' } },
    { deletedAt: { exists: false } },
    { 'lawsuit.publicationStatus': { equals: 'published' } },
    { 'lawsuit.deletedAt': { exists: false } },
  ]
  if (caseNumber === '__none__') {
    and.push({ or: [{ caseNumber: { exists: false } }, { caseNumber: { equals: '' } }] })
  } else if (caseNumber) {
    and.push({ caseNumber: { equals: caseNumber } })
  }
  return { and }
}

export function toNoticeBoardItem(doc: BoardNoticeDoc, now: Date): NoticeBoardItem | undefined {
  const parent = doc.lawsuit
  if (doc.publicationStatus !== 'published' || doc.deletedAt || !doc.slug ||
    typeof parent !== 'object' || parent === null || parent.publicationStatus !== 'published' || parent.deletedAt) {
    return undefined
  }
  return {
    title: doc.title ?? '',
    slug: doc.slug,
    caseNumber: doc.caseNumber || undefined,
    publishedAt: doc.publishedAt ?? undefined,
    lawsuitTitle: parent.title ?? '',
    category: parent.category,
    isNew: isNewNotice(doc, now),
  }
}

export async function loadNoticeBoard(payload: Pick<Payload, 'find' | 'findDistinct'>, filters: NoticeBoardFilters, now: Date) {
  const findPage = (page: number) => payload.find({
    collection: 'notices',
    where: publicNoticeBoardWhere(filters.caseNumber),
    depth: 1,
    limit: NOTICE_BOARD_PAGE_SIZE,
    page,
    sort: '-publishedAt',
    overrideAccess: true,
    select: { title: true, slug: true, caseNumber: true, publishedAt: true, lawsuit: true, publicationStatus: true, deletedAt: true },
    populate: { lawsuits: { title: true, category: true, publicationStatus: true, deletedAt: true } },
  })
  const [initial, distinct] = await Promise.all([
    findPage(filters.page),
    payload.findDistinct({ collection: 'notices', field: 'caseNumber', where: publicNoticeBoardWhere(), overrideAccess: true }),
  ])
  const pages = Math.max(1, initial.totalPages)
  const page = Math.min(filters.page, pages)
  const result = page === filters.page ? initial : await findPage(page)
  const values = distinct.values.map((value) => value.caseNumber)
  const caseNumbers = [...new Set(values.filter((value): value is string => typeof value === 'string' && value !== ''))]
    .sort((a, b) => a.localeCompare(b, 'ko'))
  return {
    items: (result.docs as unknown as BoardNoticeDoc[]).flatMap((doc) => {
      const item = toNoticeBoardItem(doc, now)
      return item ? [item] : []
    }),
    caseNumbers,
    hasUntagged: values.some((value) => !value),
    page,
    pages,
  }
}
