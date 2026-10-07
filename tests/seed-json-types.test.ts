import assert from 'node:assert/strict'
import test from 'node:test'
import type { Lawsuit } from '../src/payload-types'
import { docFromParagraphs } from '../src/seed/jihyang-data'

test('seed documents retain TipTap structure and satisfy the Payload JSON field type', () => {
  const contentBlocks: NonNullable<Lawsuit['contentBlocks']> = docFromParagraphs(['한글 본문'])
  assert.deepEqual(contentBlocks, { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '한글 본문' }] }] })
})
