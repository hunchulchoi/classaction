import type { ReindexWriter } from './reindex'

/** Strict CLI transport: no swallowed HTTP / per-shard failures or response-body logging. */
export function createReindexWriter(url: string, index: string, fetcher: typeof fetch = fetch): ReindexWriter {
  if (!url) throw new Error('OpenSearch URL required')
  const parsed = new URL(url)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid OpenSearch URL')
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(index)) throw new Error('Invalid search index')
  const base = url.replace(/\/$/, '')
  const request = async (path: string, method: string, body?: object): Promise<Response> => {
    const response = await fetcher(`${base}/${index}${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    })
    if (!response.ok) throw new Error(`Search ${method} failed (${response.status})`)
    return response
  }
  return {
    async prepare() {
      const exists = await fetcher(`${base}/${index}`, { method: 'HEAD', signal: AbortSignal.timeout(30_000) })
      if (exists.status === 404) await request('', 'PUT', {})
      else if (!exists.ok) throw new Error(`Search HEAD failed (${exists.status})`)
    },
    async prune(publicIds) {
      const response = await request('/_delete_by_query?conflicts=abort&refresh=false', 'POST', { query: { bool: { filter: [{ terms: { type: ['lawsuit', 'notice', 'faq'] } }], must_not: [{ ids: { values: publicIds } }] } } })
      const result = await response.json() as { timed_out?: boolean; failures?: unknown[]; version_conflicts?: number }
      if (result.timed_out || result.failures?.length || result.version_conflicts) throw new Error('Search cleanup incomplete')
    },
    async write(doc) {
      const response = await request(`/_doc/${encodeURIComponent(doc.id)}?refresh=false`, 'PUT', doc)
      const result = await response.json() as { _shards?: { failed?: number } }
      if (result._shards?.failed !== 0) throw new Error('Search document write incomplete')
    },
    async refresh() {
      const response = await request('/_refresh', 'POST')
      const result = await response.json() as { _shards?: { failed?: number } }
      if (result._shards?.failed !== 0) throw new Error('Search refresh incomplete')
    },
  }
}
