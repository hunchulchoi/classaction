import assert from 'node:assert/strict'
import test from 'node:test'
import { getSchema } from '@tiptap/core'
import { Node as PMNode } from '@tiptap/pm/model'
import { editorExtensions, sanitizeContentDoc, sanitizeHref } from '../src/editor/content-schema'
import { sanitizeImageSource } from '../src/editor/media-images'

type Json = Record<string, unknown>

test('image sources accept web and root-relative URLs and reject executable or ambiguous URLs', () => {
  assert.equal(sanitizeImageSource('/api/media/file/photo.webp'), '/api/media/file/photo.webp')
  assert.equal(sanitizeImageSource('https://cdn.example.com/photo.webp'), 'https://cdn.example.com/photo.webp')
  for (const source of ['//evil.example/a', '/\\evil.example/a', 'data:image/png;base64,a', 'javascript:alert(1)', 'file:///photo.png', 'https://user:pass@example.com/a', 'photo.png', '/photo\n.png']) {
    assert.equal(sanitizeImageSource(source), undefined, source)
  }
})

test('images preserve media reference, alt and caption through sanitizing and the editor schema', () => {
  const image = { type: 'image', attrs: { src: '/api/media/file/photo.webp', alt: '상담 공간', caption: '법무법인 지향', mediaId: 12 } }
  const clean = sanitizeContentDoc({ type: 'doc', content: [image, { type: 'image', attrs: { src: 'javascript:alert(1)', onerror: 'x()' } }] })
  assert.deepEqual(clean.content, [image])
  const node = PMNode.fromJSON(getSchema(editorExtensions()), clean)
  assert.doesNotThrow(() => node.check())
  assert.deepEqual(JSON.parse(JSON.stringify(node.toJSON().content?.[0])), image)
})

test('sanitizeHref allows only safe link protocols', () => {
  assert.equal(sanitizeHref('https://example.com/case'), 'https://example.com/case')
  assert.equal(sanitizeHref('http://example.com'), 'http://example.com/')
  assert.equal(sanitizeHref('mailto:case@example.com'), 'mailto:case@example.com')
  assert.equal(sanitizeHref('tel:+821012345678'), 'tel:+821012345678')
  for (const bad of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'not a url',
    '   ',
  ]) {
    assert.equal(sanitizeHref(bad), undefined, bad)
  }
})

test('sanitizeContentDoc keeps allowed formatting and round-trips through the editor schema', () => {
  const doc = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2, textAlign: 'center' },
        content: [
          {
            type: 'text',
            text: '손해배상 청구',
            marks: [
              { type: 'bold' },
              { type: 'link', attrs: { href: 'https://example.com/apply' } },
              { type: 'textStyle', attrs: { color: '#d4380d' } },
            ],
          },
        ],
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: '위약금 없음' }] }],
          },
        ],
      },
      { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: '인용' }] }] },
      { type: 'horizontalRule' },
    ],
  }
  const sanitized = sanitizeContentDoc(doc)
  const schema = getSchema(editorExtensions())
  const node = PMNode.fromJSON(schema, sanitized)
  assert.doesNotThrow(() => node.check(), 'sanitized output must satisfy the TipTap schema')
  assert.deepEqual(sanitized, doc, 'valid documents must survive sanitizing unchanged')
})

test('sanitizeContentDoc strips scripts, event attributes and unsafe marks', () => {
  const sanitized = sanitizeContentDoc({
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'click', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)', onclick: 'steal()' } }] },
          { type: 'text', text: '<img src=x onerror=alert(1)>', marks: [{ type: 'evilMark' }] },
        ],
      },
      { type: 'script', content: [{ type: 'text', text: 'alert(1)' }] },
      { type: 'iframe', attrs: { src: 'https://evil.example' } },
      { type: 'unknownBlock', content: [{ type: 'text', text: 'nested payload' }] },
    ],
  })
  const [paragraph, ...rest] = sanitized.content as { type: string; content?: unknown[] }[]
  assert.equal(paragraph.type, 'paragraph')
  const [clickText, imgText] = paragraph.content as { text: string; marks?: unknown[] }[]
  assert.equal(clickText.marks, undefined, 'link mark with unsafe href must be dropped, not kept')
  assert.equal(imgText.text, '<img src=x onerror=alert(1)>', 'raw markup stays inert text')
  assert.deepEqual(rest, [], 'unknown block nodes are removed entirely')
})

test('sanitizeContentDoc normalizes invalid structures', () => {
  assert.deepEqual(sanitizeContentDoc(null), { type: 'doc', content: [{ type: 'paragraph' }] })
  assert.deepEqual(sanitizeContentDoc({ type: 'doc' }), { type: 'doc', content: [{ type: 'paragraph' }] })
  assert.deepEqual(sanitizeContentDoc('string'), { type: 'doc', content: [{ type: 'paragraph' }] })

  const sanitized = sanitizeContentDoc({
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 9 }, content: [{ type: 'text', text: 'bad level' }] },
      { type: 'paragraph', attrs: { textAlign: 'sideways' }, content: [{ type: 'text', text: 'x' }] },
      {
        type: 'orderedList',
        attrs: { start: -5 },
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'not a list item' }] }],
      },
      { type: 'text', text: 'top-level text is invalid' },
      { type: 'paragraph', content: [{ type: 'heading', content: [{ type: 'text', text: 'block inside inline' }] }] },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'bad color',
            marks: [{ type: 'textStyle', attrs: { color: 'expression(alert(1))' } }],
          },
          { type: 'text', text: 'good color', marks: [{ type: 'textStyle', attrs: { color: '#fff' } }] },
        ],
      },
    ],
  })
  const json = JSON.stringify(sanitized)
  assert.doesNotMatch(json, /"level":9/, 'out-of-range heading level is dropped')
  assert.doesNotMatch(json, /"type":"heading","content":\[{"type":"text","text":"bad level"/, 'invalid heading falls back to paragraph')
  assert.doesNotMatch(json, /sideways/)
  assert.doesNotMatch(json, /"start":-5/)
  assert.doesNotMatch(json, /expression\(/)
  assert.match(json, /#fff/)
  assert.equal((sanitized.content as { type: string }[]).every((node) => node.type !== 'text'), true, 'bare text cannot sit at doc level')
})

test('sanitizeContentDoc enforces TipTap structural rules', () => {
  const sanitized = sanitizeContentDoc({
    type: 'doc',
    content: [
      { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'orphan item' }] }] },
      { type: 'blockquote', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] }] },
      { type: 'horizontalRule', content: [{ type: 'text', text: 'illegal child' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'first child must be paragraph' }] }] },
          { type: 'listItem', content: [] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ok' }] }] },
        ],
      },
      { type: 'codeBlock', content: [{ type: 'text', text: 'marked', marks: [{ type: 'bold' }] }, { type: 'text', text: '' }] },
      { type: 'paragraph', content: [{ type: 'text', text: '' }, { type: 'text', text: 'kept' }] },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'proto', marks: [{ type: 'constructor' }, { type: 'toString' }, { type: '__proto__' }] }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'link', marks: [{ type: 'link', attrs: { href: 'https://a.example', rel: 'opener', target: '_self' } }] },
          { type: 'text', text: 'hl', marks: [{ type: 'highlight', attrs: { color: '#fff', multicolor: true } }] },
          { type: 'text', text: 'rgb', marks: [{ type: 'textStyle', attrs: { color: 'rgb(1, 2, 3)' } }] },
        ],
      },
    ],
  })
  const schema = getSchema(editorExtensions())
  const node = PMNode.fromJSON(schema, sanitized)
  assert.doesNotThrow(() => node.check(), 'sanitized output must always satisfy the TipTap schema')
  const json = JSON.stringify(sanitized)
  assert.doesNotMatch(json, /orphan item/, 'top-level listItem is dropped')
  assert.doesNotMatch(json, /illegal child/, 'horizontalRule cannot hold children')
  assert.doesNotMatch(json, /first child must be paragraph/, 'listItem requires a paragraph first child')
  assert.equal(
    (sanitized.content as { type: string }[]).find((n) => n.type === 'blockquote'),
    undefined,
    'blockquote becomes empty after illegal child removal and is dropped',
  )
  const list = (sanitized.content as Json[]).find((n) => n.type === 'bulletList') as Json
  assert.equal((list.content as Json[]).length, 1, 'only the valid listItem survives')
  const code = (sanitized.content as Json[]).find((n) => n.type === 'codeBlock') as Json
  assert.deepEqual(code.content, [{ type: 'text', text: 'marked' }], 'codeBlock strips marks and empty text')
  assert.doesNotMatch(json, /"type":"constructor"|"type":"toString"|"type":"__proto__"/, 'prototype names cannot bypass the mark allowlist')
  assert.doesNotMatch(json, /opener|_self/, 'link rel/target is not attacker-controlled')
  assert.equal(
    ((sanitized.content as Json[])[3] as Json).type,
    'paragraph',
  )
  const linkMark = (((sanitized.content as Json[]).at(-1) as Json).content as Json[])[0].marks as Json[]
  assert.deepEqual(linkMark, [{ type: 'link', attrs: { href: 'https://a.example/' } }])
  const hlMark = (((sanitized.content as Json[]).at(-1) as Json).content as Json[])[1].marks as Json[]
  assert.deepEqual(hlMark, [{ type: 'highlight', attrs: { color: '#fff' } }], 'multicolor is an editor option, not stored data')
  const rgbMark = (((sanitized.content as Json[]).at(-1) as Json).content as Json[])[2].marks as Json[]
  assert.deepEqual(rgbMark, [{ type: 'textStyle', attrs: { color: 'rgb(1, 2, 3)' } }], 'rgb() colors survive')
})
