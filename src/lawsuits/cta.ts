import { isCtaCandidate, type RecruitmentDoc } from '../recruitment/status'

export interface CtaDoc extends RecruitmentDoc {
  id: number | string
  title?: string
  slug?: string
  applicationUrl?: string
  showCTA?: boolean
  ctaPriority?: number
  publicationStatus?: string
  deletedAt?: string | null
}

/**
 * 하단 고정 CTA 후보 선정 (UI-201).
 * 모집 가능 + CTA 허용 + 유효 URL인 문서 중 우선순위 내림차순,
 * 동률은 최신 발행순. 후보가 없으면 undefined — 바를 그리지 않는다.
 */
export function pickCtaCandidate<T extends CtaDoc>(docs: T[], now: Date): T | undefined {
  const eligible = docs.filter((doc) => isCtaCandidate(doc, now))
  const instant = (doc: CtaDoc): number => {
    const value = doc.publishedAt ?? doc.createdAt
    const time = value ? new Date(value as string).getTime() : 0
    return Number.isFinite(time) ? time : 0
  }
  return eligible.sort((a, b) => (b.ctaPriority ?? 0) - (a.ctaPriority ?? 0) || instant(b) - instant(a))[0]
}
