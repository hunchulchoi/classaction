import type { SearchDoc } from './extract'

/** OpenSearch 최소 클라이언트 — 서버 전용, 주소·자격증명은 환경변수에만 둔다. */

export const SEARCH_INDEX = process.env.OPENSEARCH_INDEX ?? 'classaction-content'

const baseUrl = (): string | undefined => process.env.OPENSEARCH_URL?.replace(/\/$/, '')

async function request(path: string, init: RequestInit = {}): Promise<Response | undefined> {
  const base = baseUrl()
  if (!base) return undefined
  const res = await fetch(`${base}${path}`, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(5000),
    headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
  })
  return res
}

export async function ensureSearchIndex(): Promise<void> {
  const exists = await request(`/${SEARCH_INDEX}`, { method: 'HEAD' })
  if (exists?.ok) return
  // 명시적 생성이 막힌 클러스터 대응: index template이 첫 문서 쓰기 시 매핑을 적용한다.
  const res = await request(`/_index_template/${SEARCH_INDEX}`, {
    method: 'PUT',
    body: JSON.stringify({
      index_patterns: [SEARCH_INDEX],
      template: {
        settings: { index: { number_of_shards: 1, number_of_replicas: 0 } },
        mappings: {
          properties: {
            sourceId: { type: 'keyword' },
            type: { type: 'keyword' },
            parentLawsuitId: { type: 'keyword' },
            title: { type: 'text', analyzer: 'nori', fields: { keyword: { type: 'keyword' } } },
            body: { type: 'text', analyzer: 'nori' },
            url: { type: 'keyword' },
            recruitmentStatus: { type: 'keyword' },
            recruitmentDeadline: { type: 'date' },
            publishedAt: { type: 'date' },
            updatedAt: { type: 'date' },
          },
        },
      },
    }),
  })
  if (!res?.ok) throw new Error(`search index template failed: ${res?.status}`)
}

export async function indexSearchDoc(doc: SearchDoc): Promise<void> {
  const res = await request(`/${SEARCH_INDEX}/_doc/${doc.id}?refresh=false`, { method: 'PUT', body: JSON.stringify(doc) })
  if (!res?.ok) throw new Error(`index ${doc.id} failed: ${res?.status}`)
}

export async function deleteSearchDoc(id: string): Promise<void> {
  const res = await request(`/${SEARCH_INDEX}/_doc/${id}`, { method: 'DELETE' })
  if (res && !res.ok && res.status !== 404) throw new Error(`delete ${id} failed: ${res.status}`)
}

export interface SearchHit<T = SearchDoc> {
  _id: string
  _score: number
  _source: T
}

export async function searchDocs(body: object): Promise<{ hits: SearchHit[]; total: number } | undefined> {
  const res = await request(`/${SEARCH_INDEX}/_search`, { method: 'POST', body: JSON.stringify(body) })
  if (!res?.ok) return undefined
  const json = (await res.json()) as { timed_out?: boolean; hits?: { total?: { value?: number } | number; hits?: SearchHit[] } }
  if (json.timed_out) return undefined
  const total = typeof json.hits?.total === 'number' ? json.hits.total : (json.hits?.total?.value ?? 0)
  return { hits: json.hits?.hits ?? [], total }
}
