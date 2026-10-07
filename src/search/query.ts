/** 검색 파라미터 검증·OS 쿼리 조립 (SEARCH-001). */

export const MAX_PAGE_SIZE = 20
export const SEARCH_TYPES = ['lawsuit', 'notice', 'faq'] as const
export type SearchType = (typeof SEARCH_TYPES)[number]

export interface SearchParams {
  q: string
  type?: SearchType
  lawsuitId?: number
  status?: string
  sort: 'relevance' | 'latest'
  page: number
  size: number
}

const STATUS_VALUES = ['recruiting', 'inProgress', 'recruitmentClosed', 'concluded']

export function parseSearchParams(raw: Record<string, string | string[] | undefined>): SearchParams {
  const pick = (key: string): string | undefined => {
    const value = raw[key]
    return typeof value === 'string' ? value : undefined
  }
  const type = pick('type')
  const sort = pick('sort')
  const status = pick('status')
  return {
    q: (pick('q') ?? '').slice(0, 100),
    type: type === 'case' ? 'lawsuit' : type && (SEARCH_TYPES as readonly string[]).includes(type) ? (type as SearchType) : undefined,
    lawsuitId: Number.isInteger(Number(pick('lawsuitId'))) && Number(pick('lawsuitId')) > 0 ? Number(pick('lawsuitId')) : undefined,
    status: status && STATUS_VALUES.includes(status) ? status : undefined,
    sort: sort === 'latest' ? 'latest' : 'relevance',
    page: Math.max(1, Math.floor(Number(pick('page'))) || 1),
    size: Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(Number(pick('size'))) || 10)),
  }
}

export function buildSearchQuery(params: SearchParams): { query: object; sort?: object[]; from: number; size: number } {
  const must: object[] = []
  const filter: object[] = []
  if (params.q.trim()) {
    must.push({
      multi_match: {
        query: params.q.trim(),
        fields: ['title^3', 'body'],
      },
    })
  } else {
    must.push({ match_all: {} })
  }
  if (params.type) filter.push({ term: { type: params.type } })
  if (params.lawsuitId !== undefined) {
    filter.push({ term: { parentLawsuitId: params.lawsuitId } })
  }
  if (params.status) filter.push({ term: { recruitmentStatus: params.status } })
  return {
    query: { bool: { must, filter } },
    sort: params.sort === 'latest' ? [{ publishedAt: 'desc' }] : undefined,
    from: (params.page - 1) * params.size,
    size: params.size,
  }
}

/** 응답용 요청: 오프셋은 실제 페이지 크기 기준, 수량은 size+1(hasNext 관측용). */
export function searchRequest(params: SearchParams): { query: object; sort?: object[]; from: number; size: number } {
  const { query, sort } = buildSearchQuery(params)
  return { query, sort, from: (params.page - 1) * params.size, size: params.size + 1 }
}

export function parseSuggestionParams(raw: Record<string, string | string[] | undefined>): SearchParams {
  const params = parseSearchParams(raw)
  return { ...params, q: params.q.trim(), page: 1, size: 5, sort: 'relevance' }
}

/** Nori prefixes plus literal title matching for incomplete Korean morphology. */
export function buildSuggestionQuery(params: SearchParams): { query: object; from: number; size: number; timeout: string } {
  const base = buildSearchQuery(params).query as { bool: { must: object[]; filter: object[] } }
  const literal = params.q.trim().replace(/[\\*?]/g, '\\$&')
  return {
    query: { bool: { filter: base.bool.filter, should: [
      { multi_match: { query: params.q.trim(), type: 'bool_prefix', fields: ['title'] } },
      { wildcard: { 'title.keyword': { value: `*${literal}*`, case_insensitive: true } } },
    ], minimum_should_match: 1 } },
    from: 0,
    size: 6,
    timeout: '500ms',
  }
}
