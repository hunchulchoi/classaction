/**
 * 모집 마감·공개 정렬·CTA 판정 공통 로직 (CMS-104).
 * 저장된 상태와 마감 시각으로 유효 상태를 파생한다.
 */

export type RecruitmentStatus = 'recruiting' | 'recruitmentClosed' | 'inProgress' | 'concluded'

export interface RecruitmentDoc {
  recruitmentStatus?: RecruitmentStatus | string | null
  recruitmentDeadline?: string | Date | null
  publicationStatus?: string | null
  deletedAt?: string | Date | null
  publishedAt?: string | Date | null
  createdAt?: string | Date | null
  showCTA?: boolean | null
  applicationUrl?: string | null
  slug?: string | null
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000

/** 'YYYY-MM-DD'(Asia/Seoul) → 다음 날 00:00 KST instant. */
export function kstDateToExclusiveDeadline(date: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
  if (!match) return undefined
  const [year, month, day] = match.slice(1).map(Number)
  const startOfDayUtc = Date.UTC(year, month - 1, day)
  const parsed = new Date(startOfDayUtc)
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return undefined
  return new Date(startOfDayUtc + 24 * 60 * 60 * 1000 - KST_OFFSET_MS)
}

const toInstant = (value: string | Date | null | undefined): number | undefined => {
  if (!value) return undefined
  const time = (value instanceof Date ? value : new Date(value)).getTime()
  return Number.isFinite(time) ? time : undefined
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const NAIVE_DATETIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/

/**
 * 모집 기한 값을 instant로 환산한다.
 * 날짜 전용은 종료일 다음 날 00:00 KST, 오프셋 없는 시각은 KST로 해석한다.
 */
function deadlineInstant(value: string | Date | null | undefined): number | undefined {
  if (!value) return undefined
  if (value instanceof Date) return toInstant(value)
  const text = value.trim()
  if (DATE_ONLY.test(text)) return kstDateToExclusiveDeadline(text)?.getTime()
  const naive = NAIVE_DATETIME.exec(text)
  if (naive) {
    const [year, month, day, hour, minute, second] = naive.slice(1).map((part) => Number(part ?? 0))
    return Date.UTC(year, month - 1, day, hour, minute, second ?? 0) - KST_OFFSET_MS
  }
  return toInstant(text)
}

/** deadline이 지난 모집중만 모집마감으로 보정한다. 다른 상태는 그대로. */
export function effectiveRecruitmentStatus(law: RecruitmentDoc, now: Date): RecruitmentStatus {
  const status = (law.recruitmentStatus ?? 'recruiting') as RecruitmentStatus
  if (status !== 'recruiting') return status
  const deadline = deadlineInstant(law.recruitmentDeadline)
  if (deadline !== undefined && now.getTime() >= deadline) return 'recruitmentClosed'
  return 'recruiting'
}

export const PUBLIC_STATUS_RANK: Record<RecruitmentStatus, number> = {
  recruiting: 0,
  inProgress: 1,
  recruitmentClosed: 2,
  concluded: 3,
}

const publishInstant = (law: RecruitmentDoc): number => toInstant(law.publishedAt) ?? toInstant(law.createdAt) ?? 0

/** 공개 목록: 모집중 → 진행중 → 모집마감 → 종결, 그룹 내 최신 발행순, 동률 slug 오름차. */
export function comparePublicLawsuits(a: RecruitmentDoc, b: RecruitmentDoc, now: Date): number {
  const rank = (law: RecruitmentDoc) => PUBLIC_STATUS_RANK[effectiveRecruitmentStatus(law, now)] ?? PUBLIC_STATUS_RANK.concluded
  const rankDiff = rank(a) - rank(b)
  if (rankDiff !== 0) return rankDiff
  const publishDiff = publishInstant(b) - publishInstant(a)
  if (publishDiff !== 0) return publishDiff
  return (a.slug ?? '').localeCompare(b.slug ?? '')
}

const ALLOWED_APPLICATION_PROTOCOLS = new Set(['http:', 'https:'])

export function isCtaCandidate(law: RecruitmentDoc, now: Date): boolean {
  if (law.publicationStatus !== 'published' || law.deletedAt) return false
  if (law.recruitmentDeadline != null && deadlineInstant(law.recruitmentDeadline) === undefined) return false
  if (!law.showCTA || effectiveRecruitmentStatus(law, now) !== 'recruiting') return false
  if (typeof law.applicationUrl !== 'string') return false
  try {
    return ALLOWED_APPLICATION_PROTOCOLS.has(new URL(law.applicationUrl).protocol)
  } catch {
    return false
  }
}

/** 스케줄러/보정 조회가 공유하는 만료 모집 조건. */
export function expiredRecruitmentWhere(now: Date) {
  return {
    and: [
      { recruitmentStatus: { equals: 'recruiting' } },
      { recruitmentDeadline: { less_than_equal: now.toISOString() } },
    ],
  }
}
