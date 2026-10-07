import assert from 'node:assert/strict'
import test from 'node:test'
import { Lawsuits } from '../src/collections/Lawsuits'

async function base(query: Record<string, unknown>, pathname = "/admin/collections/lawsuits") {
  const filter = Lawsuits.admin?.baseFilter
  assert.ok(filter, 'admin lists must filter before fetching draft versions')
  return filter({ req: { query, pathname }, limit: 10, page: 1, sort: '-updatedAt' } as never)
}

test('default list only shows active real documents even without client filter hydration', async () => {
  assert.deepEqual(await base({}), { and: [{ id: { exists: true } }, { deletedAt: { exists: false } }] })
  assert.deepEqual(await base({ search: 'QA' }), { and: [{ id: { exists: true } }, { deletedAt: { exists: false } }] })
})

test('archive and active routes filter before pagination and exclude orphan versions', async () => {
  assert.deepEqual(await base({ status: 'deleted' }), { and: [{ id: { exists: true } }, { deletedAt: { exists: true } }] })
  assert.deepEqual(await base({ status: 'active' }), { and: [{ id: { exists: true } }, { deletedAt: { exists: false } }] })
})

test('URL deletion filters still work when Payload removes custom status during refinement', async () => {
  for (const exists of [true, false]) {
    assert.deepEqual(await base({ where: { or: [{ and: [{ deletedAt: { exists } }] }] } }), { id: { exists: true } })
  }
  const mixed = { or: [{ deletedAt: { exists: true } }, { deletedAt: { exists: false } }] }
  assert.deepEqual(await base({ where: mixed }), { id: { exists: true } }, 'custom mixed filters are preserved')
})

test('relationship drawers do not add a conflicting deletion filter to their separate query', async () => {
  assert.deepEqual(await base({}, '/'), { id: { exists: true } })
})
