import assert from 'node:assert/strict'
import test from 'node:test'
import { syncSearchIndex } from '../src/hooks/sync-search'

const published = { id: 7, title: 'Persisted title', slug: 'persisted', publicationStatus: 'published', _status: 'draft' }

async function run(doc: Record<string, unknown>, sources: Record<string, unknown>, slug = 'lawsuits') {
  const savedFetch = globalThis.fetch
  const savedURL = process.env.OPENSEARCH_URL
  const writes: { method: string; url: string; body?: Record<string, unknown> }[] = []
  const reads: Record<string, unknown>[] = []
  const req = { transactionID: 'same-transaction', payload: {
    findByID: async (args: Record<string, unknown>) => {
      reads.push(args)
      const source = sources[`${args.collection}/${args.id}`]
      if (source instanceof Error || !source) throw new Error('source unavailable')
      return source
    },
    find: async (args: Record<string, unknown>) => {
      reads.push(args)
      const source = sources[`${args.collection}/children`]
      if (source instanceof Error) throw source
      const pages = sources[`${args.collection}/pages`] as unknown[][] | undefined
      const page = Number(args.page ?? 1)
      return { docs: pages?.[page - 1] ?? source ?? [], hasNextPage: Boolean(pages && page < pages.length) }
    },
  } }
  process.env.OPENSEARCH_URL = 'https://search.test.invalid'
  globalThis.fetch = async (input, init) => {
    if (init?.method !== 'HEAD') writes.push({ method: init?.method ?? 'GET', url: String(input), body: init?.body ? JSON.parse(String(init.body)) : undefined })
    return new Response(null, { status: 200 })
  }
  const previousError = console.error
  console.error = () => {}
  try {
    assert.equal(await syncSearchIndex({ doc, collection: { slug }, req } as never), doc)
    return { writes, reads, req }
  } finally {
    globalThis.fetch = savedFetch
    console.error = previousError
    if (savedURL === undefined) delete process.env.OPENSEARCH_URL
    else process.env.OPENSEARCH_URL = savedURL
  }
}

test('published business-state content is indexed despite Payload draft status', async () => {
  const result = await run(published, { 'lawsuits/7': published })
  assert.equal(result.writes[0]?.method, 'PUT')
  assert.equal(result.writes[0]?.body?.title, 'Persisted title')
  assert.equal(result.reads[0]?.draft, false)
  assert.equal(result.reads[0]?.req, result.req, 'read shares the write transaction')
  assert.equal(result.reads[0]?.trash, true, 'persisted soft-deleted sources must remain readable for index removal')
})

test('autosave and partial changes cannot replace persisted public content with draft data', async () => {
  const result = await run({ id: 7, _status: 'draft', title: 'Secret draft', publicationStatus: 'private' }, { 'lawsuits/7': published })
  assert.equal(result.writes[0]?.body?.title, 'Persisted title')
  assert.equal(JSON.stringify(result.writes).includes('Secret draft'), false)
})

test('persisted private or deleted content is removed even when callback claims publication', async () => {
  for (const source of [{ ...published, publicationStatus: 'private' }, { ...published, deletedAt: '2026-10-07T00:00:00Z' }]) {
    const result = await run({ ...published, _status: 'published' }, { 'lawsuits/7': source })
    assert.equal(result.writes[0]?.method, 'DELETE')
  }
})

test('failed source or parent reads leave existing search documents untouched', async () => {
  assert.deepEqual((await run({ ...published, _status: 'published' }, {})).writes, [])
  const child = { ...published, lawsuit: 9 }
  assert.deepEqual((await run(child, { 'faqs/7': child }, 'faqs')).writes, [])
})

test('child visibility and URL use persisted parent, never populated callback draft', async () => {
  const child = { ...published, lawsuit: 9 }
  const result = await run({ ...child, lawsuit: { id: 9, slug: 'secret' } }, {
    'faqs/7': child, 'lawsuits/9': { ...published, id: 9, slug: 'public-parent' },
  }, 'faqs')
  assert.equal(result.writes[0]?.body?.url, '/case/public-parent#faq')
  const hidden = await run(child, { 'faqs/7': child, 'lawsuits/9': { ...published, id: 9, publicationStatus: 'private' } }, 'faqs')
  assert.equal(hidden.writes[0]?.method, 'DELETE')
})

test('parent refresh indexes persisted draft-status children and passes transaction', async () => {
  const child = { ...published, id: 8, lawsuit: 7, question: 'Public question' }
  const result = await run(published, { 'lawsuits/7': published, 'faqs/children': [child] })
  assert.equal(result.writes.length, 2)
  assert.equal(result.writes[1]?.body?.url, '/case/persisted#faq')
  assert.ok(result.reads.every((read) => read.req === result.req && read.draft === false))
  assert.ok(result.reads.every((read) => read.trash === true))
})

test('parent refresh processes every child page without dropping archived children', async () => {
  const active = { ...published, id: 8, lawsuit: 7 }
  const deleted = { ...published, id: 9, lawsuit: 7, deletedAt: '2026-10-07T00:00:00Z' }
  const result = await run(published, { 'lawsuits/7': published, 'faqs/pages': [[active], [deleted]] })
  assert.deepEqual(result.writes.map(({ method }) => method), ['PUT', 'PUT', 'DELETE'])
  assert.match(result.writes[2]!.url, /faq-9$/)
})

test('failed child listing never deletes previously indexed children', async () => {
  const result = await run(published, { 'lawsuits/7': published, 'notices/children': new Error('read failed') })
  assert.equal(result.writes.length, 1, 'only the independently verified parent can change')
  assert.equal(result.writes[0]?.body?.id, 'lawsuit-7')
})
