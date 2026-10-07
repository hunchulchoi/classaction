import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RichContent } from '../src/components/RichContent'

const render = (doc: unknown, context?: Parameters<typeof RichContent>[0]['context']) => renderToStaticMarkup(createElement(RichContent, { doc, context }))

test('renders uploaded inline photos with accessible alt text and escaped captions', () => {
  const html = render({ type: 'doc', content: [
    { type: 'image', attrs: { src: '/api/media/file/office.webp', alt: '사무실 <전경>', caption: '지향 <안내>', mediaId: 12, onerror: 'alert(1)' } },
    { type: 'image', attrs: { src: 'data:text/html,evil', alt: 'unsafe' } },
  ] })
  assert.match(html, /<figure class="rich-content-image" style="margin:24px 0">/)
  assert.match(html, /src="\/api\/media\/file\/office.webp"/)
  assert.match(html, /alt="사무실 &lt;전경&gt;"/)
  assert.match(html, /<figcaption[^>]*>지향 &lt;안내&gt;<\/figcaption>/)
  assert.doesNotMatch(html, /onerror|data:text|unsafe/)
})

test('renders document structure and formatting marks', () => {
  const html = render({
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '사건 개요' }] },
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
        content: [
          { type: 'text', text: '굵게', marks: [{ type: 'bold' }] },
          { type: 'text', text: '기울임', marks: [{ type: 'italic' }] },
          { type: 'text', text: '밑줄', marks: [{ type: 'underline' }] },
          { type: 'text', text: '취소', marks: [{ type: 'strike' }] },
          { type: 'text', text: '색상', marks: [{ type: 'textStyle', attrs: { color: '#d4380d' } }] },
          { type: 'text', text: '강조', marks: [{ type: 'highlight', attrs: { color: '#ffe58f' } }] },
        ],
      },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '항목' }] }] },
        ],
      },
      { type: 'orderedList', attrs: { start: 3 }, content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '세번째' }] }] }] },
      { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: '인용' }] }] },
      { type: 'horizontalRule' },
      { type: 'paragraph', content: [{ type: 'text', text: '줄' }, { type: 'hardBreak' }, { type: 'text', text: '바꿈' }] },
      { type: 'codeBlock', attrs: { language: 'text' }, content: [{ type: 'text', text: 'code <x>' }] },
    ],
  })
  for (const fragment of [
    '<h2>사건 개요</h2>',
    'text-align:center',
    '<strong>굵게</strong>',
    '<em>기울임</em>',
    '<u>밑줄</u>',
    '<s>취소</s>',
    'color:#d4380d',
    'background-color:#ffe58f',
    '<ul><li><p>항목</p></li></ul>',
    '<ol start="3"><li><p>세번째</p></li></ol>',
    '<blockquote><p>인용</p></blockquote>',
    '<hr/>',
    '줄<br/>바꿈',
    '<pre><code>code &lt;x&gt;</code></pre>',
  ]) {
    assert.ok(html.includes(fragment), `missing: ${fragment}\n${html}`)
  }
})

test('renders safe links with rel/target and drops unsafe hrefs', () => {
  const html = render({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: '안전 링크', marks: [{ type: 'link', attrs: { href: 'https://example.com/a', target: '_self', rel: 'opener' } }] },
          { type: 'text', text: '위험 링크', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] },
        ],
      },
    ],
  })
  assert.match(html, /<a href="https:\/\/example\.com\/a"[^>]*>안전 링크<\/a>/)
  assert.match(html, /target="_blank"/)
  assert.match(html, /rel="noopener noreferrer"/)
  assert.doesNotMatch(html, /"opener"|"_self"/, 'stored link attrs cannot weaken rel/target')
  assert.doesNotMatch(html, /javascript:/)
  assert.ok(html.includes('위험 링크'), 'text remains even when the link is stripped')
})

test('never emits event handlers or raw markup', () => {
  const html = render({
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: '<script>alert(1)</script>' }] },
      { type: 'script', attrs: { onclick: 'x()' }, content: [{ type: 'text', text: 'evil' }] },
    ],
  })
  assert.doesNotMatch(html, /on\w+=/i)
  assert.ok(html.includes('&lt;script&gt;'), 'markup is escaped, not executed')
  assert.doesNotMatch(html, /evil/)
})

test('falls back to an empty document for invalid input', () => {
  assert.equal(render(null), '<div class="rich-content"></div>')
})

test('renders preset blocks per type and falls back for unknown types', () => {
  const block = (blockType: string, data: Record<string, unknown>) => ({
    type: 'presetBlock',
    attrs: { blockType, blockId: crypto.randomUUID(), version: 1, data },
  })
  const html = render(
    {
      type: 'doc',
      content: [
        block('timeline', { steps: [{ date: '2026-01-15', title: '소장 접수', description: '서울중앙지법' }, { date: '', title: '판결 선고', description: '' }] }),
        block('damageList', { items: [{ name: '이름·연락처', status: 'leaked', description: '피해 범위 확인' }, { name: '계좌번호', status: 'encrypted', description: '' }] }),
        block('feeStructure', {
          preset: 'free',
          items: [
            { label: '착수금', amount: '0원', unit: '1인', condition: '선착순' },
            { label: '성공보수', amount: '', unit: '', condition: '' },
          ],
          steps: [{ title: '온라인 신청', description: '서류 제출' }],
        }),
        block('faqList', { heading: '자주 묻는 질문' }),
        block('notices', { caseNumber: '2026가합1234' }),
        block('futureBlockType', { some: 'data' }),
        block('constructor', { some: 'data' }),
        block('__proto__', { some: 'data' }),
      ],
    },
    {
      faqItems: [
        { question: '비용은?', answer: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '무료입니다' }] }] } },
      ],
      noticeItems: [
        { title: '변론기일 변경', slug: 'hearing-2', publishedAt: '2026-10-07T00:00:00Z', isNew: true },
        { title: '증인신문 안내', slug: 'witness-1', publishedAt: '2026-01-01T00:00:00Z', isNew: false },
      ],
    },
  )
  for (const fragment of [
    'pb-timeline',
    '2026-01-15',
    '<strong>소장 접수</strong>',
    '일정 미정',
    'pb-badge--leaked',
    '유출 확인',
    'pb-badge--encrypted',
    '<dt>착수금</dt>',
    '0원',
    '금액 별도 안내',
    'pb-fee-steps',
    '<strong>온라인 신청</strong>',
    '<summary>비용은?</summary>',
    '무료입니다',
    '사건번호 <strong>2026가합1234</strong>',
    '/notices/hearing-2',
    'pb-badge--new',
    '증인신문 안내',
    'pb-unsupported',
    'data-block-type="futureBlockType"',
  ]) {
    assert.ok(html.includes(fragment), `missing: ${fragment}\n${html}`)
  }
  assert.doesNotMatch(html, /some.*data.*data-block-type|on\w+=/i)
  assert.equal((html.match(/pb-unsupported/g) ?? []).length, 3, 'constructor/__proto__ must hit the fallback, not a component lookup')
})

test('faqList shows an empty state without context items', () => {
  const html = render({
    type: 'doc',
    content: [{ type: 'presetBlock', attrs: { blockType: 'faqList', blockId: crypto.randomUUID(), version: 1, data: { heading: '' } } }],
  })
  assert.ok(html.includes('자주 묻는 질문'))
  assert.ok(html.includes('등록된 질문이 없습니다'))
})
