import assert from 'node:assert/strict'
import test from 'node:test'
import { reindexSearch, type ReindexSource, type ReindexWriter } from '../src/search/reindex'
import { createReindexWriter } from '../src/search/reindex-writer'

const published = (id: number, extra = {}) => ({ id, publicationStatus: 'published', _status: 'published', deletedAt: null, slug: `case-${id}`, title: `발행 ${id}`, ...extra })

test('rebuild recovers imported #55 IDs across pages and only indexes public original documents', async () => {
  const rows = {
    lawsuits: [...Array.from({ length: 8 }, (_, i) => published(i + 10)), published(18, { publicationStatus: 'draft' }), published(19, { deletedAt: '2026-10-01' }), published(20, { _status: 'draft', title: 'seed 공개 원본' })],
    notices: [...Array.from({ length: 5 }, (_, i) => published(i + 2, { lawsuit: 10 })), published(7, { lawsuit: 18 }), published(8, { lawsuit: 19 }), published(9, { lawsuit: 999 }), published(10), published(11, { deletedAt: '2026-10-01' })],
    faqs: [...Array.from({ length: 5 }, (_, i) => published(i + 1, { lawsuit: { id: 17 } })), published(6, { lawsuit: 20 })],
  }
  const source: ReindexSource = { async find(args) {
    assert.equal(args.draft, false)
    assert.equal(args.depth, 0)
    assert.equal(args.overrideAccess, true)
    assert.equal(args.sort, 'id')
    const all = rows[args.collection]
    const start = (args.page - 1) * args.limit
    return { docs: all.slice(start, start + args.limit), hasNextPage: start + args.limit < all.length }
  } }
  const indexed: import('../src/search/extract').SearchDoc[] = []
  const events: string[] = []
  const writer: ReindexWriter = {
    async prepare() { events.push('prepare') },
    async prune(ids) { assert.deepEqual(ids, indexed.map(doc => doc.id)); events.push('prune') },
    async write(doc) { indexed.push(doc); events.push(doc.id) },
    async refresh() { events.push('refresh') },
  }
  const result = await reindexSearch(source, writer, 3)
  assert.deepEqual(indexed.map((doc) => doc.id), [...Array.from({ length: 8 }, (_, i) => `lawsuit-${i + 10}`), 'lawsuit-20', ...Array.from({ length: 5 }, (_, i) => `notice-${i + 2}`), 'notice-10', ...Array.from({ length: 5 }, (_, i) => `faq-${i + 1}`), 'faq-6'])
  assert.equal(indexed.find((doc) => doc.id === 'lawsuit-20')?.title, 'seed 공개 원본', 'custom publication status controls visibility of the original, not Payload draft metadata')
  assert.equal(indexed.find((doc) => doc.id === 'faq-5')?.url, '/case/case-17#faq')
  assert.deepEqual(result, { indexed: 21, skipped: 6 })
  assert.equal(events[0], 'prepare')
  assert.equal(events.at(-2), 'prune')
  assert.equal(events.at(-1), 'refresh')
})

test('source failure leaves index intact; write or refresh failure rejects', async () => {
  let reset = false
  const writer: ReindexWriter = { async prepare() { reset = true }, async prune() {}, async write() { throw new Error('write failed') }, async refresh() {} }
  await assert.rejects(reindexSearch({ async find() { throw new Error('read failed') } }, writer), /read failed/)
  assert.equal(reset, false)
  const source: ReindexSource = { async find({ collection }) { return { docs: collection === 'lawsuits' ? [published(10)] : [], hasNextPage: false } } }
  await assert.rejects(reindexSearch(source, writer), /write failed/)
  await assert.rejects(reindexSearch(source, { ...writer, async write() {}, async refresh() { throw new Error('refresh failed') } }), /refresh failed/)
})

test('writer prepares an empty index and prunes only stale managed IDs after writes', async () => {
  const calls: { url: string; method?: string; body?: unknown }[] = []
  const writer = createReindexWriter('http://search.invalid', 'test-content', async (url, init) => {
    calls.push({ url: String(url), method: init?.method, body: init?.body && JSON.parse(String(init.body)) })
    if (init?.method === 'HEAD') return new Response(null, { status: 404 })
    return Response.json({ failures: [], _shards: { failed: 0 } })
  })
  await writer.prepare()
  await writer.write({ id: 'lawsuit-10', sourceId: 10, type: 'lawsuit', title: 'title', body: '', url: '/case/test' })
  await writer.prune(['lawsuit-10'])
  await writer.refresh()
  assert.equal(calls[1].method, 'PUT')
  assert.deepEqual(calls[3].body, { query: { bool: { filter: [{ terms: { type: ['lawsuit', 'notice', 'faq'] } }], must_not: [{ ids: { values: ['lawsuit-10'] } }] } } })
  assert.match(calls[2].url, /_doc\/lawsuit-10\?refresh=false$/)
  assert.match(calls.at(-1)!.url, /\/_refresh$/)
})

test('writer rejects HTTP, deletion partial failures/timeouts, refresh shard failures and absent URL', async () => {
  assert.throws(() => createReindexWriter('', 'test'), /URL/)
  for (const response of [() => new Response(null, { status: 503 }), () => Response.json({ failures: [{ reason: 'blocked' }] }), () => Response.json({ timed_out: true })]) {
    const writer = createReindexWriter('http://search.invalid', 'test', async (_url, init) => init?.method === 'HEAD' ? new Response(null) : response())
    await assert.rejects(writer.prune(['lawsuit-10']))
  }
  const writer = createReindexWriter('http://search.invalid', 'test', async () => Response.json({ _shards: { failed: 1 } }))
  await assert.rejects(writer.refresh())
  const unavailable = createReindexWriter('http://search.invalid', 'test', async () => new Response(null, { status: 403 }))
  await assert.rejects(unavailable.write({ id: 'faq-1', sourceId: 1, type: 'faq', title: 'q', body: '', url: '/case/a#faq' }))
})

test('CLI fails nonzero before boot without configuration and never prints raw errors', async () => {
  const { spawnSync } = await import('node:child_process')
  const result = spawnSync(process.execPath, ['--import=tsx', 'scripts/reindex-search.ts'], {
    cwd: process.cwd(), env: { NODE_ENV: 'test' }, encoding: 'utf8', timeout: 10_000,
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Search reindex failed/)
  assert.doesNotMatch(result.stderr, /ERR_MODULE_NOT_FOUND|DATABASE_URL|password|stack|at /)
})

test('successful HTTP document write with failed shards is still a failure', async () => {
  const writer = createReindexWriter('http://search.invalid', 'test', async () => Response.json({ _shards: { failed: 1 } }, { status: 201 }))
  await assert.rejects(writer.write({ id: 'faq-1', sourceId: 1, type: 'faq', title: 'q', body: '', url: '/case/a#faq' }))
})

test('runtime disables env-loading type generation and database initialization writes', async () => {
  const { prepareReindexConfig, prepareReindexDatabase } = await import('../src/search/reindex-runtime')
  const config = { typescript: { autoGenerate: true }, jobs: { autoRun: [] } } as unknown as import('payload').SanitizedConfig
  prepareReindexConfig(config)
  assert.equal(config.typescript.autoGenerate, false)
  assert.deepEqual(config.jobs.autoRun, [])
  const db = { disableCreateDatabase: false, extensions: { pg: true }, push: true, prodMigrations: [], poolOptions: { options: '-c statement_timeout=5000' } }
  prepareReindexDatabase(db)
  assert.equal(db.disableCreateDatabase, true)
  assert.deepEqual(db.extensions, {})
  assert.equal(db.push, false)
  assert.equal(db.prodMigrations, undefined)
  assert.match(db.poolOptions.options, /statement_timeout=5000 -c default_transaction_read_only=on$/)
})

test('repair upserts all public documents before pruning stale IDs so failed writes keep existing documents', async () => {
  const events: string[] = []
  const source: ReindexSource = { async find({ collection }) { return { docs: collection === 'lawsuits' ? [published(10)] : [], hasNextPage: false } } }
  const writer = {
    async reset() { events.push('destructive reset') },
    async prepare() { events.push('prepare') },
    async write() { events.push('write'); throw new Error('write failed') },
    async prune() { events.push('prune') },
    async refresh() { events.push('refresh') },
  }
  await assert.rejects(reindexSearch(source, writer), /write failed/)
  assert.deepEqual(events, ['prepare', 'write'])
})
