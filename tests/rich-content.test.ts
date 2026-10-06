import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RichContent } from '../src/components/RichContent'

const render = (doc: unknown) => renderToStaticMarkup(createElement(RichContent, { doc }))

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
  const html = render({
    type: 'doc',
    content: [
      block('timeline', { steps: [{ date: '2026-01-15', title: '소장 접수', description: '서울중앙지법' }] }),
      block('damageList', { leaked: ['이름', '휴대전화'], encrypted: ['계좌번호'] }),
      block('feeStructure', { preset: 'free', items: [{ label: '착수금', value: '0원' }] }),
      block('faqList', { items: [{ question: '비용은?', answer: '무료입니다' }] }),
      block('notices', { caseNumber: '2026가합1234' }),
      block('futureBlockType', { some: 'data' }),
      block('constructor', { some: 'data' }),
      block('__proto__', { some: 'data' }),
    ],
  })
  for (const fragment of [
    'pb-timeline',
    '2026-01-15',
    '<strong>소장 접수</strong>',
    'pb-damage-leaked',
    '<li>휴대전화</li>',
    'pb-damage-encrypted',
    '참가비 0원 · 성공보수형',
    '<dt>착수금</dt><dd>0원</dd>',
    '<summary>비용은?</summary>',
    '<p>무료입니다</p>',
    '사건번호 <strong>2026가합1234</strong>',
    'pb-unsupported',
    'data-block-type="futureBlockType"',
  ]) {
    assert.ok(html.includes(fragment), `missing: ${fragment}\n${html}`)
  }
  assert.doesNotMatch(html, /some.*data.*data-block-type|on\w+=/i)
  assert.equal((html.match(/pb-unsupported/g) ?? []).length, 3, 'constructor/__proto__ must hit the fallback, not a component lookup')
})
