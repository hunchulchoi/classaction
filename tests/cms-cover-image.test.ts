import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenAllFields } from 'payload'
import { Lawsuits } from '../src/collections/Lawsuits'
import { Notices } from '../src/collections/Notices'

test('article covers offer the image picker while storing the existing media relationship', () => {
  for (const collection of [Lawsuits, Notices]) {
    const field = flattenAllFields({ fields: collection.fields }).find(field => field.name === 'featuredImage')
    assert.ok(field)
    assert.equal(field.type, 'relationship')
    if (field.type !== 'relationship') throw new Error('cover must be a relationship')
    assert.equal(field.relationTo, 'media')
    assert.equal(field.admin?.components?.Field, '@/components/fields/CoverImageField#CoverImageField')
  }
})
