import assert from 'node:assert/strict'
import test from 'node:test'
import type { Where } from 'payload'
import { Lawsuits } from '../src/collections/Lawsuits'
import { deletedLawsuitListWhere, lawsuitListWhereForState, hasLawsuitDeletedAtState } from '../src/admin/lawsuit-trash-filter'

test('lawsuit archive route filters the admin list to records that have a deletion timestamp', () => {
  assert.deepEqual(deletedLawsuitListWhere(), { 'deletedAt': { exists: true } })
  assert.deepEqual(deletedLawsuitListWhere({ title: { like: 'QA' } }), {
    and: [{ title: { like: 'QA' } }, { deletedAt: { exists: true } }],
  })
  assert.ok((Lawsuits.admin?.components?.beforeList ?? []).includes('@/components/admin/LawsuitTrashFilter#LawsuitTrashFilter'))
})

test('leaving the archive explicitly selects active lawsuits while preserving other filters', () => {
  const where: Where = { and: [{ title: { like: 'QA' } }, { deletedAt: { exists: true } }] }
  assert.deepEqual(lawsuitListWhereForState(where, false), {
    and: [{ title: { like: 'QA' } }, { deletedAt: { exists: false } }],
  })
  assert.equal(hasLawsuitDeletedAtState(lawsuitListWhereForState(where, false), false), true)
})

test('archive filter state is found recursively in Payload where clauses', () => {
  assert.equal(hasLawsuitDeletedAtState({ or: [{ title: { equals: 'A' } }, { deletedAt: { exists: false } }] }, false), true)
  assert.equal(hasLawsuitDeletedAtState({ title: { equals: 'A' } }, true), false)
})
