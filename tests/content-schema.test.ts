import assert from 'node:assert/strict'
import test from 'node:test'
import { getSchema } from '@tiptap/core'
import { Node as PMNode } from '@tiptap/pm/model'
import { editorExtensions, sanitizeContentDoc, sanitizeHref } from '../src/editor/content-schema'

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
              { type: 'link', attrs: { href: 'https://example.com/apply', target: '_blank' } },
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
