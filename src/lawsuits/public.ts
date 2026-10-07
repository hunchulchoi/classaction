import { flattenAllFields, type Where } from 'payload'
import { Lawsuits } from '../collections/Lawsuits'

/** 공개 대시보드 계약 (WEB-001). 라벨·필터·페이지 규칙을 한곳에 둔다. */

const categoryOptions = (flattenAllFields({ fields: Lawsuits.fields }).find((f) => f.name === 'category') as { options: { value: string; label: string }[] }).options
export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(categoryOptions.map((o) => [o.value, o.label]))
export const CATEGORY_VALUES = categoryOptions.map((o) => o.value)

const statusOptions = (flattenAllFields({ fields: Lawsuits.fields }).find((f) => f.name === 'recruitmentStatus') as { options: { value: string; label: string }[] }).options
export const STATUS_LABELS: Record<string, string> = Object.fromEntries(statusOptions.map((o) => [o.value, o.label]))
export const STATUS_VALUES = statusOptions.map((o) => o.value)

export const STEP_LABELS = ['원고 모집', '모집 마감', '소송 진행', '판결']
export const PAGE_SIZE = 9

export interface LawsuitFilters {
  category?: string
  status?: string
  page: number
}

export function parseLawsuitFilters(params: Record<string, string | string[] | undefined>): LawsuitFilters {
  const pick = (key: string): string | undefined => {
    const value = params[key]
    return typeof value === 'string' ? value : undefined
  }
  const category = pick('category')
  const status = pick('status')
  const page = Math.max(1, Math.floor(Number(pick('page'))) || 1)
  return {
    category: category && CATEGORY_VALUES.includes(category) ? category : undefined,
    status: status && STATUS_VALUES.includes(status) ? status : undefined,
    page,
  }
}

export interface PublicLawsuitDoc {
  id: number | string
  title?: string
  slug?: string
  category?: string
  summary?: string
  recruitmentStatus?: string
  recruitmentStart?: string
  recruitmentDeadline?: string
  stage?: number
  featuredImage?: { url?: string; alt?: string } | number | null
}

export function filterLawsuits<T extends PublicLawsuitDoc>(docs: T[], filters: Pick<LawsuitFilters, 'category' | 'status'>): T[] {
  return docs.filter(
    (doc) =>
      (!filters.category || doc.category === filters.category) && (!filters.status || doc.recruitmentStatus === filters.status),
  )
}

const dateDot = (value: string): string => {
  const d = new Date(value)
  return `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}.${d.getUTCDate()}`
}

export function formatPeriod(doc: Pick<PublicLawsuitDoc, 'recruitmentStart' | 'recruitmentDeadline'>): string {
  const start = doc.recruitmentStart ? dateDot(doc.recruitmentStart) : undefined
  const end = doc.recruitmentDeadline ? dateDot(doc.recruitmentDeadline) : undefined
  if (start && end) return `${start} – ${end}`
  if (end) return `${end} 까지`
  return start ?? ''
}

export function stageIndex(stage: unknown): number {
  const value = typeof stage === 'number' && Number.isFinite(stage) ? Math.round(stage) : 1
  return Math.min(4, Math.max(1, value))
}

/** 상세 페이지 공통 조회 조건 — 목록과 같은 공개 게이트를 slug에 적용한다. */
export function publicLawsuitBySlugWhere(slug: string): Where {
  return {
    and: [
      { slug: { equals: slug } },
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
    ],
  }
}
