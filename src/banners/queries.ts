import type { Where } from 'payload'

/** 플로팅 배너 공개 조회 (UI-203). 활성·발행·미삭제만, 순서는 sortOrder 오름차순. */
export function activeBannerWhere(): Where {
  return {
    and: [
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
      { isActive: { equals: true } },
    ],
  }
}
