import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { splitHighlights, searchSnippet } from '../src/search/highlight'
import { buildSuggestionQuery, parseSuggestionParams } from '../src/search/query'
import { HighlightText } from '../src/components/public/HighlightText'
import { HeaderSearch } from '../src/components/public/HeaderSearch'

test('highlight splits literal, case-insensitive query terms without regex interpretation', () => {
  assert.deepEqual(splitHighlights('개인정보 유출과 개인정보 보호', '개인정보'), [
    { text: '개인정보', match: true }, { text: ' 유출과 ', match: false },
    { text: '개인정보', match: true }, { text: ' 보호', match: false },
  ])
  assert.deepEqual(splitHighlights('A+B [FAQ]', 'a+b [faq]'), [
    { text: 'A+B', match: true }, { text: ' ', match: false }, { text: '[FAQ]', match: true },
  ])
  assert.deepEqual(splitHighlights('본문', '  '), [{ text: '본문', match: false }])
})

test('highlight renders untrusted text as escaped React text and marks only matches', () => {
  const html = renderToStaticMarkup(createElement(HighlightText, { text: '<script>FAQ</script>', query: 'faq' }))
  assert.match(html, /&lt;script&gt;<mark class="search-highlight">FAQ<\/mark>&lt;\/script&gt;/)
  assert.doesNotMatch(html, /<script>/)
})

test('search snippet includes a matching term beyond the beginning of the body', () => {
  const text = `${'서론 '.repeat(90)}개인정보 유출 안내 ${'후문 '.repeat(90)}`
  const snippet = searchSnippet(text, '개인정보')
  assert.ok(snippet.includes('개인정보'))
  assert.ok(snippet.startsWith('…'))
  assert.ok(snippet.endsWith('…'))
  assert.ok(snippet.length <= 122)
})

test('suggestions use title prefix matching with bounded query and size', () => {
  const params = parseSuggestionParams({ q: '  개인정보  ', page: '999', size: '999', type: 'notice' })
  assert.equal(params.q, '개인정보')
  assert.equal(params.page, 1)
  assert.equal(params.size, 5)
  assert.equal(parseSuggestionParams({ q: 'x'.repeat(150) }).q.length, 100)
  const request = buildSuggestionQuery(params)
  assert.equal(request.from, 0)
  assert.equal(request.size, 6)
  assert.deepEqual(request.query, { bool: { should: [
    { multi_match: { query: '개인정보', type: 'bool_prefix', fields: ['title'] } },
    { wildcard: { 'title.keyword': { value: '*개인정보*', case_insensitive: true } } },
  ], minimum_should_match: 1, filter: [{ term: { type: 'notice' } }] } })
  const literal = JSON.stringify(buildSuggestionQuery(parseSuggestionParams({ q: 'a*?\\b' })))
  assert.ok(literal.includes(JSON.stringify('*a\\*\\?\\\\b*')))
})

test('header search exposes accessible autocomplete semantics and an ordinary GET fallback', () => {
  const html = renderToStaticMarkup(createElement(HeaderSearch))
  assert.match(html, /role="combobox"/)
  assert.match(html, /aria-autocomplete="list"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /action="\/search"/)
  assert.match(html, /name="q"/)
  assert.match(html, /autoComplete="off"/)
})

test('OpenSearch suggestions revalidate visibility and parent access before returning titles', async () => {
  const { runSearch } = await import('../src/search/run')
  const originalFetch = globalThis.fetch
  const originalUrl = process.env.OPENSEARCH_URL
  process.env.OPENSEARCH_URL = 'http://search-test.invalid'
  const hits = [
    { _id: 'lawsuit-1', _source: { type: 'lawsuit', sourceId: 1, title: '개인정보 공개', body: '공개 본문', url: '/case/public' } },
    { _id: 'lawsuit-2', _source: { type: 'lawsuit', sourceId: 2, title: '개인정보 비공개', body: '비공개 본문', url: '/case/private' } },
    { _id: 'notice-3', _source: { type: 'notice', sourceId: 3, title: '개인정보 부모 비공개', body: '숨김', url: '/notices/private' } },
    { _id: 'notice-4', _source: { type: 'notice', sourceId: 4, title: '개인정보 공지', body: '공개', url: '/notices/public' } },
    { _id: 'faq-5', _source: { type: 'faq', sourceId: 5, title: '개인정보 삭제 FAQ', body: '삭제', url: '/case/public#faq' } },
  ]
  let queried = false
  globalThis.fetch = async (_url, init) => {
    if (init?.method === 'HEAD') return new Response(null, { status: 200 })
    const request = JSON.parse(init?.body as string)
    assert.equal(request.query.bool.should[0].multi_match.type, 'bool_prefix')
    assert.deepEqual(request.query.bool.should[0].multi_match.fields, ['title'])
    assert.equal(request.size, 6)
    queried = true
    return Response.json({ hits: { hits, total: { value: 5 } } })
  }
  const payload = {
    find: async ({ collection, where }: { collection: string; where: unknown }) => {
      assert.match(JSON.stringify(where), /"publicationStatus":\{"equals":"published"\}/)
      assert.match(JSON.stringify(where), /"deletedAt":\{"exists":false\}/)
      return { docs: collection === 'lawsuits' ? [{ id: 1 }] : collection === 'notices' ? [{ id: 3, lawsuit: 2 }, { id: 4 }] : [] }
    },
    findByID: async () => ({ id: 2, publicationStatus: 'private' }),
  }
  try {
    const result = await runSearch(payload as unknown as Parameters<typeof runSearch>[0], parseSuggestionParams({ q: '개인정' }), 'suggest')
    assert.equal(queried, true)
    assert.deepEqual(result?.items.map(item => item.id), ['lawsuit-1', 'notice-4'])
    assert.doesNotMatch(JSON.stringify(result), /비공개|삭제|숨김/)
  } finally {
    globalThis.fetch = originalFetch
    if (originalUrl === undefined) delete process.env.OPENSEARCH_URL
    else process.env.OPENSEARCH_URL = originalUrl
  }
})

test('timed-out OpenSearch responses are unavailable instead of incomplete recommendations', async () => {
  const { searchDocs } = await import('../src/search/index')
  const originalFetch = globalThis.fetch
  const originalUrl = process.env.OPENSEARCH_URL
  process.env.OPENSEARCH_URL = 'http://search-test.invalid'
  globalThis.fetch = async () => Response.json({ timed_out: true, hits: { hits: [], total: { value: 0 } } })
  try {
    assert.equal(await searchDocs({}), undefined)
  } finally {
    globalThis.fetch = originalFetch
    if (originalUrl === undefined) delete process.env.OPENSEARCH_URL
    else process.env.OPENSEARCH_URL = originalUrl
  }
})
