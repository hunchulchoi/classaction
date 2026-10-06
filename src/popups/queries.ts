import type { Where } from 'payload'

/** 예약 팝업 공개 조회 (UI-202). 서버 시각 기준으로 활성 창만 통과시킨다. */
export function activePopupWhere(now: Date): Where {
  const iso = now.toISOString()
  return {
    and: [
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
      { isActive: { equals: true } },
      { or: [{ startAt: { exists: false } }, { startAt: { less_than_equal: iso } }] },
      { or: [{ endAt: { exists: false } }, { endAt: { greater_than: iso } }] },
    ],
  }
}

/** "오늘 안 보기" 만료 시각: 다음 KST 자정(UTC 15:00)을 반환한다. */
export function kstHideUntil(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  kst.setUTCHours(24, 0, 0, 0)
  return new Date(kst.getTime() - 9 * 60 * 60 * 1000).toISOString()
}
