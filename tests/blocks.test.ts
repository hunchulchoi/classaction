import assert from 'node:assert/strict'
import test from 'node:test'
import { BLOCK_DEFINITIONS, getBlockDefinition } from '../src/editor/blocks/registry'
import { sanitizeContentDoc } from '../src/editor/content-schema'
import { getSchema } from '@tiptap/core'
import { Node as PMNode } from '@tiptap/pm/model'
import { editorExtensions } from '../src/editor/content-schema'

type Json = Record<string, unknown>

test('five preset block definitions share the common contract', () => {
  for (const type of ['timeline', 'damageList', 'feeStructure', 'faqList', 'notices'] as const) {
    const def = getBlockDefinition(type)
    assert.ok(def, `${type} must be registered`)
    assert.equal(def.type, type)
    assert.equal(typeof def.label, 'string')
    assert.ok(def.label.length > 0)
    assert.equal(Number.isInteger(def.version) && def.version >= 1, true, `${type} needs a schema version`)
    assert.ok(Array.isArray(def.fields) && def.fields.length > 0, `${type} needs field specs`)
    const data = def.defaultData()
    const sanitized = def.sanitizeData(data)
    assert.deepEqual(sanitized, data, `${type} defaults must already be clean`)
    assert.equal(typeof def.validateData(sanitized), 'object', `${type} must report validation errors`)
  }
  assert.equal(BLOCK_DEFINITIONS.length, 5)
})

test('block sanitize drops unknown keys, truncates, and cleans strings', () => {
  const timeline = getBlockDefinition('timeline')
  const cleaned = timeline.sanitizeData({
    steps: [
      { date: ' 2026-01-15 ', title: ' 소장 접수 ', description: ' 서울중앙지법 ', extra: 'drop me' },
      { date: 123, title: null, description: { nested: true } },
      'not an object',
    ],
    hack: '<script>',
  })
  assert.deepEqual(cleaned, {
    steps: [
      { date: '2026-01-15', title: '소장 접수', description: '서울중앙지법' },
      { date: '', title: '', description: '' },
      { date: '', title: '', description: '' },
    ],
  })
})

test('block validate reports required field errors in Korean', () => {
  const timeline = getBlockDefinition('timeline')
  assert.ok(timeline.validateData(timeline.sanitizeData({ steps: [] })).length > 0, 'empty steps must fail')
  const errors = timeline.validateData(timeline.sanitizeData({ steps: [{ date: '', title: '', description: '' }] }))
  assert.ok(errors.length >= 2, JSON.stringify(errors))
  const valid = timeline.validateData(timeline.sanitizeData({ steps: [{ date: '2026-01-15', title: '접수', description: '' }] }))
  assert.deepEqual(valid, [])

  const damage = getBlockDefinition('damageList')
  assert.ok(damage.validateData(damage.sanitizeData({ leaked: [], encrypted: [] })).length > 0)
  assert.deepEqual(damage.validateData(damage.sanitizeData({ leaked: ['이름'], encrypted: [] })), [])

  const faq = getBlockDefinition('faqList')
  assert.ok(faq.validateData(faq.sanitizeData({ items: [{ question: 'Q', answer: '' }] })).length > 0)
  assert.deepEqual(faq.validateData(faq.sanitizeData({ items: [{ question: 'Q', answer: 'A' }] })), [])

  const notices = getBlockDefinition('notices')
  assert.ok(notices.validateData(notices.sanitizeData({ caseNumber: '' })).length > 0)
  assert.deepEqual(notices.validateData(notices.sanitizeData({ caseNumber: '2026가합1234' })), [])

  const fee = getBlockDefinition('feeStructure')
  assert.ok(fee.validateData(fee.sanitizeData({ preset: 'bogus', items: [] })).length > 0)
  assert.deepEqual(
    fee.validateData(fee.sanitizeData({ preset: 'free', items: [{ label: '착수금', value: '0원' }] })),
    [],
  )
})

test('validators stay safe on raw unsanitized data', () => {
  const damage = getBlockDefinition('damageList')
  assert.doesNotThrow(() => damage.validateData({ leaked: null, encrypted: 'x' } as never))
  assert.ok(damage.validateData({ leaked: [null, ''], encrypted: [] } as never).length > 0, 'empty strings must not satisfy required')
  assert.deepEqual(damage.validateData(damage.sanitizeData({ leaked: ['이름'] })), [])

  const fee = getBlockDefinition('feeStructure')
  assert.ok(fee.validateData({ preset: null, items: [{ label: 'x', value: 'y' }] } as never).length > 0, 'invalid select value must fail')
  assert.doesNotThrow(() => fee.validateData({ preset: 'free', items: [null, { label: 'a', value: 'b' }] } as never))

  const faq = getBlockDefinition('faqList')
  assert.doesNotThrow(() => faq.validateData({ items: ['nope'] } as never))
  assert.ok(faq.validateData({ items: ['nope'] } as never).length > 0)
})

test('block ids deduplicate case-insensitively', () => {
  const id = 'A0D3BB9E-1111-4222-8333-444455556666'
  const sanitized = sanitizeContentDoc({
    type: 'doc',
    content: [
      { type: 'presetBlock', attrs: { blockType: 'notices', blockId: id, data: { caseNumber: 'x' } } },
      { type: 'presetBlock', attrs: { blockType: 'notices', blockId: id.toLowerCase(), data: { caseNumber: 'y' } } },
    ],
  })
  const [a, b] = sanitized.content as { attrs: { blockId: string } }[]
  assert.notEqual(a.attrs.blockId.toLowerCase(), b.attrs.blockId.toLowerCase(), 'case variants of one id must not coexist')
})

test('sanitizeContentDoc handles presetBlock nodes end to end', () => {
  const doc = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: '앞 단락' }] },
      {
        type: 'presetBlock',
        attrs: {
          blockType: 'timeline',
          data: { steps: [{ date: '2026-01-15', title: '소장 접수', description: '' }] },
        },
      },
      { type: 'presetBlock', attrs: { blockType: 'timeline', blockId: 'dup', data: { steps: [{ date: 'd', title: 't' }] } } },
      { type: 'presetBlock', attrs: { blockType: 'neverSeenBlock', data: { anything: 1 } } },
      { type: 'paragraph', content: [{ type: 'text', text: '뒤 단락' }] },
    ],
  }
  const sanitized = sanitizeContentDoc(doc)
  assert.equal((sanitized.content as Json[]).length, 5, 'block order and surrounding paragraphs are preserved')
  const [p1, b1, b2, b3, p2] = sanitized.content as Json[]
  assert.equal(p1.type, 'paragraph')
  assert.equal(p2.type, 'paragraph')
  for (const block of [b1, b2]) {
    assert.equal(block.type, 'presetBlock')
    const attrs = block.attrs as Json
    assert.match(attrs.blockId as string, /^[0-9a-f-]{36}$/, 'missing/invalid ids get a fresh UUID')
    assert.equal(attrs.version, 1)
  }
  assert.notEqual((b1.attrs as Json).blockId, (b2.attrs as Json).blockId, 'duplicate block ids are regenerated')
  assert.equal((b3.attrs as Json).blockType, 'neverSeenBlock', 'unknown types are kept for renderer fallback')
  assert.deepEqual((b3.attrs as Json).data, {}, 'unknown type payload is dropped')

  const schema = getSchema(editorExtensions())
  assert.doesNotThrow(() => PMNode.fromJSON(schema, sanitized).check(), 'blocks must satisfy the TipTap schema')
})
