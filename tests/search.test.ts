import assert from 'node:assert/strict'
import test from 'node:test'
import { extractText, toSearchDoc, searchDocId } from '../src/search/extract'
import { buildSearchQuery, parseSearchParams, MAX_PAGE_SIZE } from '../src/search/query'

test('extractText pulls only visible text from TipTap docs', () => {
  const doc = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: '쿠팡 개인정보 유출', marks: [{ type: 'link', attrs: { href: 'https://x' } }] }] },
      { type: 'heading', content: [{ type: 'text', text: '보상 안내' }] },
      { type: 'presetBlock', attrs: { blockType: 'faqList', data: { heading: '질문' } } },
      { type: 'image' },
    ],
  }
  const text = extractText(doc)
  assert.match(text, /쿠팡 개인정보 유출/)
  assert.match(text, /보상 안내/)
  assert.doesNotMatch(text, /https:\/\/x|faqList|질문/, '링크 주소·블록 내부는 색인하지 않음')
  assert.equal(extractText(null), '')
  assert.equal(extractText({ type: 'doc' }), '')
})

test('searchDocId prefixes the content type to the source id', () => {
  assert.equal(searchDocId('lawsuit', 12), 'lawsuit-12')
  assert.equal(searchDocId('faq', 'ab'), 'faq-ab')
})

test('toSearchDoc builds the agreed minimal field set', () => {
  const doc = toSearchDoc('lawsuit', {
    id: 7,
    title: '쿠팡 소송',
    slug: 'coupang',
    summary: '요약',
    contentBlocks: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '본문' }] }] },
    recruitmentStatus: 'recruiting',
    recruitmentDeadline: '2026-12-31',
    publishedAt: '2026-10-01',
    updatedAt: '2026-10-05',
  })
  assert.equal(doc.id, 'lawsuit-7')
  assert.equal(doc.url, '/case/coupang')
  assert.equal(doc.title, '쿠팡 소송')
  assert.match(doc.body as string, /본문/)
  assert.equal(doc.recruitmentStatus, 'recruiting')
})

test('parseSearchParams validates and clamps inputs', () => {
  const parsed = parseSearchParams({ q: '쿠팡' })
  assert.equal(parsed.q, '쿠팡')
  assert.equal(parsed.page, 1)
  assert.equal(parsed.size, 10)
  assert.equal(parsed.sort, 'relevance')
  assert.equal(parsed.type, undefined)
  assert.equal(parseSearchParams({ q: 'x', size: '999' }).size, MAX_PAGE_SIZE)
  assert.equal(parseSearchParams({ q: 'x', page: '-2' }).page, 1)
  assert.equal(parseSearchParams({ q: 'x', sort: 'bogus' }).sort, 'relevance')
  assert.equal(parseSearchParams({ q: 'x', sort: 'latest' }).sort, 'latest')
  assert.equal(parseSearchParams({ q: 'x', type: 'bogus' }).type, undefined)
  assert.equal(parseSearchParams({ q: 'x', type: 'faq' }).type, 'faq')
  assert.equal(parseSearchParams({ q: 'x', type: 'case' }).type, 'lawsuit')
})

test('buildSearchQuery scopes to the nori fields and safe filters', () => {
  const { query, sort } = buildSearchQuery({ q: '개인정보', type: 'notice', sort: 'relevance', page: 1, size: 10 })
  const json = JSON.stringify(query)
  assert.match(json, /nori|title|body/)
  assert.match(json, /notice/)
  assert.equal(sort, undefined, 'relevance keeps default scoring')
  const latest = buildSearchQuery({ q: 'x', sort: 'latest', page: 1, size: 10 })
  assert.deepEqual(latest.sort, [{ publishedAt: 'desc' }])
})

test('extractText also indexes preset block data and select labels', async () => {
  const { extractSearchBody } = await import('../src/search/extract')
  const doc = {
    summary: '손해배상 청구 요약',
    contentBlocks: {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: '본문 문단' }] },
        {
          type: 'presetBlock',
          attrs: {
            blockType: 'timeline',
            data: { steps: [{ date: '2026-10-01', title: '변론기일', description: '서울중앙지법' }] },
          },
        },
      ],
    },
  }
  const body = extractSearchBody(doc)
  for (const needle of ['손해배상 청구 요약', '본문 문단', '변론기일', '서울중앙지법']) {
    assert.match(body, new RegExp(needle), `missing ${needle}`)
  }
})

test('searchRequest keeps the original page offset while probing size+1', async () => {
  const { searchRequest } = await import('../src/search/query')
  const req = searchRequest({ q: 'x', sort: 'relevance', page: 2, size: 10 })
  assert.equal(req.from, 10, 'offset must use the real page size, not the probe size')
  assert.equal(req.size, 11, 'probe fetches one extra hit for hasNext')
})

test('toSearchDoc resolves a numeric parent id into the parent slug', async () => {
  const { toSearchDoc } = await import('../src/search/extract')
  const doc = toSearchDoc('faq', { id: 3, question: '질문?', lawsuit: 7 }, { slug: 'coupang' })
  assert.equal(doc.url, '/case/coupang#faq')
})

test('FAQ answers are indexed as visible rich text without links or internal fields', () => {
  const result = toSearchDoc('faq', {
    id: 1, question: '참여 안내', lawsuit: 10,
    answer: { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', text: '참가비는 10,000원입니다.', marks: [{ type: 'link', attrs: { href: 'https://private.invalid' } }] }] },
      { type: 'presetBlock', attrs: { blockType: 'timeline', data: { steps: [{ date: '2026-10-01', title: '답변 공개', description: 'FAQ 본문' }] } } },
      { type: 'image', attrs: { src: 'https://private.invalid/image' } },
    ] },
    auditReason: '내부 검토 사유',
  }, { slug: 'public-case' })
  assert.match(result.body, /참가비는 10,000원/)
  assert.match(result.body, /답변 공개/)
  assert.doesNotMatch(result.body, /private.invalid|내부 검토 사유/)
  assert.equal(result.url, '/case/public-case#faq')
})
