import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenAllFields, type CollectionConfig, type Field } from 'payload'
import { Lawsuits } from '../src/collections/Lawsuits'
import { Notices } from '../src/collections/Notices'
import { FAQs } from '../src/collections/FAQs'

const collections = [Lawsuits, Notices, FAQs]
const fieldNames = (fields: Field[]) => flattenAllFields({ fields }).map((field) => field.name)
const sidebarFields = (collection: CollectionConfig) => collection.fields.filter((field) => field.admin?.position === 'sidebar')

test('writing canvas keeps titles, pictures and prose together while settings use the sidebar', () => {
  const expected = new Map<CollectionConfig, string[]>([
    [Lawsuits, ['title', 'featuredImage', 'summary', 'contentBlocks']],
    [Notices, ['title', 'featuredImage', 'contentBlocks']],
    [FAQs, ['question', 'answer']],
  ])
  for (const collection of collections) {
    const canvas = collection.fields.filter((field) => field.admin?.position !== 'sidebar' && !(field.admin && 'hidden' in field.admin && field.admin.hidden))
    assert.deepEqual(fieldNames(canvas), expected.get(collection), `${collection.slug} shows only writing fields in its main canvas`)
    const settings = fieldNames(sidebarFields(collection))
    for (const name of ['publicationStatus', 'assignee', 'publishedAt', 'deletedAt', 'deletedBy', 'auditReason']) {
      assert.ok(settings.includes(name), `${collection.slug}.${name} belongs in settings`)
    }
  }
})

test('rare settings start folded and recruitment dates share a row', () => {
  for (const collection of collections) {
    const advanced = sidebarFields(collection).find((field) => field.type === 'collapsible' && fieldNames(field.fields).includes('deletedAt'))
    assert.ok(advanced && advanced.type === 'collapsible')
    assert.equal(advanced.admin?.initCollapsed, true, `${collection.slug} hides destructive and audit settings until opened`)
  }
  const period = sidebarFields(Lawsuits).find((field) => field.type === 'collapsible' && fieldNames(field.fields).includes('recruitmentStart'))
  assert.ok(period && period.type === 'collapsible')
  const row = period.fields.find((field) => field.type === 'row')
  assert.ok(row && row.type === 'row')
  assert.deepEqual(fieldNames(row.fields), ['recruitmentStart', 'recruitmentDeadline'])
})

test('presentational groups keep all existing field paths at the document root', () => {
  const expected = new Map<CollectionConfig, string[]>([
    [Lawsuits, ['title', 'slug', 'category', 'summary', 'featuredImage', 'bodyMedia', 'recruitmentStart', 'recruitmentDeadline', 'recruitmentStatus', 'stage', 'contentBlocks', 'applicationUrl', 'showCTA', 'ctaPriority', 'publicationStatus', 'publishedAt', 'deletedAt', 'deletedBy', 'assignee', 'auditReason']],
    [Notices, ['title', 'slug', 'caseNumber', 'featuredImage', 'bodyMedia', 'lawsuit', 'contentBlocks', 'publicationStatus', 'publishedAt', 'deletedAt', 'deletedBy', 'assignee', 'auditReason']],
    [FAQs, ['question', 'answer', 'bodyMedia', 'lawsuit', 'sortOrder', 'publicationStatus', 'publishedAt', 'deletedAt', 'deletedBy', 'assignee', 'auditReason']],
  ])
  for (const collection of collections) {
    const names = fieldNames(collection.fields)
    assert.deepEqual([...names].sort(), [...expected.get(collection)!].sort())
    assert.equal(new Set(names).size, names.length, `${collection.slug} has no repeated data fields`)
    const media = flattenAllFields({ fields: collection.fields }).find((field) => field.name === 'bodyMedia')
    assert.ok(media)
    assert.equal(media.type, 'relationship')
    assert.equal(media.admin?.hidden, true, 'legacy media links remain stored without a manual field')
    assert.notEqual(media.hidden, true, 'admin hiding must not hide media data from the API')
  }
})
