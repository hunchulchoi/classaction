import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DeletedStatusCell } from '../src/components/admin/DeletedStatusCell'
import { flattenAllFields, type Where } from 'payload'
import { validateWhereQuery } from 'payload/shared'
import { Lawsuits } from '../src/collections/Lawsuits'
import { deletedLawsuitListWhere, lawsuitListWhereForState, hasLawsuitDeletedAtState, archiveListColumns, requestedLawsuitListWhere, isDeletedLawsuitListWhere } from '../src/admin/lawsuit-trash-filter'

test('lawsuit archive route filters the admin list to records that have a deletion timestamp', () => {
  assert.deepEqual(deletedLawsuitListWhere(), { or: [{ and: [{ deletedAt: { exists: true } }] }] })
  assert.deepEqual(deletedLawsuitListWhere({ title: { like: 'QA' } }), {
    or: [{ and: [{ title: { like: 'QA' } }, { deletedAt: { exists: true } }] }],
  })
  assert.ok((Lawsuits.admin?.components?.beforeList ?? []).includes('@/components/admin/LawsuitTrashFilter#LawsuitTrashFilter'))
})

test('leaving the archive explicitly selects active lawsuits while preserving other filters', () => {
  const where: Where = { and: [{ title: { like: 'QA' } }, { deletedAt: { exists: true } }] }
  assert.deepEqual(lawsuitListWhereForState(where, false), {
    or: [{ and: [{ title: { like: 'QA' } }, { deletedAt: { exists: false } }] }],
  })
  assert.equal(hasLawsuitDeletedAtState(lawsuitListWhereForState(where, false), false), true)
})

test('archive filter state is found recursively in Payload where clauses', () => {
  assert.equal(hasLawsuitDeletedAtState({ or: [{ title: { equals: 'A' } }, { deletedAt: { exists: false } }] }, false), true)
  assert.equal(hasLawsuitDeletedAtState({ title: { equals: 'A' } }, true), false)
})


test('archive query is visible in Payload filter panel without losing OR search conditions', () => {
  const where: Where = { or: [{ title: { like: 'QA' } }, { publicationStatus: { equals: 'draft' } }] }
  const filtered = lawsuitListWhereForState(where, true)
  assert.equal(validateWhereQuery(filtered), true)
  assert.deepEqual(filtered, {
    or: [
      { and: [{ title: { like: 'QA' } }, { deletedAt: { exists: true } }] },
      { and: [{ publicationStatus: { equals: 'draft' } }, { deletedAt: { exists: true } }] },
    ],
  })
  assert.deepEqual(lawsuitListWhereForState(filtered, false), {
    or: [
      { and: [{ title: { like: 'QA' } }, { deletedAt: { exists: false } }] },
      { and: [{ publicationStatus: { equals: 'draft' } }, { deletedAt: { exists: false } }] },
    ],
  })
})

test('lawsuit list exposes a readable deletion state cell and default column', () => {
  assert.ok(Lawsuits.admin?.defaultColumns?.includes('deletedAt'))
  const field = flattenAllFields({ fields: Lawsuits.fields }).find((field) => field.name === 'deletedAt')
  assert.equal(field?.label, '삭제 상태')
  assert.equal(field?.admin?.components?.Cell, '@/components/admin/DeletedStatusCell#DeletedStatusCell')
})


test('nested archive filter normalization preserves every predicate and branch', () => {
  const where: Where = {
    title: { like: 'QA' },
    and: [{ or: [{ category: { equals: 'consumer' } }, { category: { equals: 'privacy' } }] }],
    or: [{ title: { not_equals: 'ignore' } }],
  }
  assert.deepEqual(lawsuitListWhereForState(where, true), {
    or: [
      { and: [{ title: { like: 'QA' } }, { category: { equals: 'consumer' } }, { title: { not_equals: 'ignore' } }, { deletedAt: { exists: true } }] },
      { and: [{ title: { like: 'QA' } }, { category: { equals: 'privacy' } }, { title: { not_equals: 'ignore' } }, { deletedAt: { exists: true } }] },
    ],
  })
})

test('complex filter normalization bounds expansion without discarding existing clauses', () => {
  const where: Where = { and: Array.from({ length: 7 }, (_, index) => ({ or: [
    { [`field${index}`]: { equals: 'A' } }, { [`field${index}`]: { equals: 'B' } },
  ] })) }
  const filtered = lawsuitListWhereForState(where, true)
  assert.deepEqual(filtered, { and: [where, { deletedAt: { exists: true } }] })
  assert.deepEqual(lawsuitListWhereForState(filtered, true), filtered, 'complex fallback must not repeatedly wrap the where query')
})


test('deletion list cell distinguishes archived documents from active documents', () => {
  const archived = renderToStaticMarkup(createElement(DeletedStatusCell, { cellData: '2026-10-07T00:00:00.000Z' }))
  assert.match(archived, /삭제됨 · 보관함/)
  assert.match(archived, /2026-10-07 09:00:00 KST/)
  const active = renderToStaticMarkup(createElement(DeletedStatusCell, { cellData: '' }))
  assert.match(active, /활성/)
  assert.doesNotMatch(active, /삭제됨/)
})


test('archive entry makes deletion column visible while preserving saved columns and ordering', () => {
  assert.deepEqual(archiveListColumns(['title', '-deletedAt', 'updatedAt', '-category']), ['title', 'deletedAt', 'updatedAt', '-category'])
  assert.deepEqual(archiveListColumns(['title', 'updatedAt']), ['title', 'updatedAt', 'deletedAt'])
  assert.deepEqual(archiveListColumns(['title', 'deletedAt']), ['title', 'deletedAt'])
  assert.equal(archiveListColumns(undefined), undefined)
})

 test('archive columns accept Payload URL JSON without splitting it into characters', () => {
  assert.deepEqual(archiveListColumns('["title","updatedAt"]'), ['title', 'updatedAt', 'deletedAt'])
  assert.equal(archiveListColumns('invalid'), undefined)
 })

test('implicit mixed OR filters retain their original meaning', () => {
 const where: Where = { or: [{ and: [{ title: { equals: 'A' } }, { deletedAt: { exists: true } }] }, { deletedAt: { exists: false } }] }
 assert.equal(requestedLawsuitListWhere(where, null), where)
})

test('mixed active and deleted OR filters are not labeled as an archive', () => {
 assert.equal(isDeletedLawsuitListWhere({ or: [{ deletedAt: { exists: true } }, { deletedAt: { exists: false } }] }), false)
 assert.equal(isDeletedLawsuitListWhere({ or: [{ and: [{ title: { equals: 'A' } }, { deletedAt: { exists: true } }] }] }), true)
})
