import type { Where } from 'payload'

/**
 * 사건별 공지 공통 조회·N 배지 (CMS-111).
 * N 배지 기간은 제안값 7일 — 발주처 확정 전 조정 가능하도록 상수로 둔다.
 */

export const NOTICE_NEW_BADGE_DAYS = 7

export interface NoticeLike {
  publishedAt?: string | Date | null
}

export interface NoticeItem {
  title: string
  slug: string
  publishedAt: string | null
  isNew: boolean
}

const instant = (value: string | Date | null | undefined): number | undefined => {
  if (!value) return undefined
  const time = (value instanceof Date ? value : new Date(value)).getTime()
  return Number.isFinite(time) ? time : undefined
}

/** 서버 게시시각(publishedAt) 기준으로 신규 공지 기간 안인지 판정한다. */
export function isNewNotice(notice: NoticeLike, now: Date): boolean {
  const published = instant(notice.publishedAt)
  if (published === undefined || published > now.getTime()) return false
  return now.getTime() - published < NOTICE_NEW_BADGE_DAYS * 24 * 60 * 60 * 1000
}

/** 상세 탭·프리셋 공지 블록이 공유하는 공개 조회 조건. 사건 FK로만 범위를 정한다. */
export function publicNoticesWhere(lawsuitId: number | string): Where {
  return {
    and: [
      { lawsuit: { equals: lawsuitId } },
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
    ],
  }
}

export function toNoticeItem(doc: { title?: unknown; slug?: unknown; publishedAt?: unknown }, now: Date): NoticeItem {
  const publishedAt = doc.publishedAt
  return {
    title: typeof doc.title === 'string' ? doc.title : '',
    slug: typeof doc.slug === 'string' ? doc.slug : '',
    publishedAt: typeof publishedAt === 'string' ? publishedAt : publishedAt instanceof Date ? publishedAt.toISOString() : null,
    isNew: isNewNotice({ publishedAt: publishedAt as NoticeLike['publishedAt'] }, now),
  }
}
