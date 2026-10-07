import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenAllFields } from 'payload'
import { syncDeletedBy, validateRestore } from '../src/hooks/soft-delete'
import { deletedAtFields } from '../src/collections/fields/deletedAt'
import { Lawsuits } from '../src/collections/Lawsuits'
import { Notices } from '../src/collections/Notices'
import { FAQs } from '../src/collections/FAQs'
import { Popups } from '../src/collections/Popups'
import { Banners } from '../src/collections/Banners'

const hookArgs = (over: Record<string, unknown>) => ({ data: {}, originalDoc: undefined, req: { payload: {} }, ...over }) as never

test('syncDeletedBy records the actor on delete and clears it on restore', () => {
  const data = { deletedAt: '2026-10-06T00:00:00.000Z' }
  const out = syncDeletedBy(hookArgs({ data, originalDoc: { deletedAt: null }, req: { payload: {}, user: { id: 42 } } }))
  assert.equal(out.deletedBy, 42)

  const restored = syncDeletedBy(hookArgs({ data: { deletedAt: null }, originalDoc: { deletedAt: '2026-01-01T00:00:00Z' }, req: { payload: {}, user: { id: 42 } } }))
  assert.equal(restored.deletedBy, null)

  const system = syncDeletedBy(hookArgs({ data, originalDoc: { deletedAt: null }, req: { payload: {} } }))
  assert.equal(system.deletedBy, null, 'system deletions record no user')
})

test('syncDeletedBy ignores updates that do not touch deletedAt', () => {
  const data = { title: 'edit only' }
  const out = syncDeletedBy(hookArgs({ data, originalDoc: { deletedAt: '2026-01-01T00:00:00Z', deletedBy: 7 } }))
  assert.equal('deletedBy' in out, false, 'unrelated edits must not clear deletedBy')
})

test('validateRestore blocks restore when a media relation is broken', async () => {
  const payload = {
    findByID: async ({ id }: { id: number }) => {
      if (id === 99) throw new Error('not found')
      return { id }
    },
  }
  const base = { originalDoc: { deletedAt: '2026-01-01T00:00:00Z' }, req: { payload } }
  await assert.rejects(
    validateRestore(hookArgs({ data: { deletedAt: null, featuredImage: 99 }, ...base })),
    (err: Error & { status?: number; data?: { errors?: { message: string }[] } }) => {
      assert.match(err.data?.errors?.[0]?.message ?? '', /복원 불가/)
      assert.equal(err.status, 400, 'restore conflicts surface as a validation error, not a 500')
      return true
    },
  )
  const ok = await validateRestore(hookArgs({ data: { deletedAt: null, featuredImage: 5, bodyMedia: [6, { id: 7 }] }, ...base }))
  assert.ok(ok)
})

test('validateRestore is inert unless deletedAt is explicitly cleared', async () => {
  const data = { title: 'x' }
  const out = await validateRestore(hookArgs({ data, originalDoc: { deletedAt: '2026-01-01T00:00:00Z' } }))
  assert.equal(out, data, 'partial updates pass through untouched')
  const kept = await validateRestore(hookArgs({ data: { deletedAt: '2026-01-01T00:00:00Z' }, originalDoc: { deletedAt: '2026-01-01T00:00:00Z' } }))
  assert.ok(kept)
})

test('all trash-enabled collections expose deletedBy and wire the hooks', () => {
  for (const collection of [Lawsuits, Notices, FAQs, Popups, Banners]) {
    const names = flattenAllFields({ fields: collection.fields }).map((f) => f.name)
    assert.ok(names.includes('deletedAt'), `${collection.slug} keeps deletedAt`)
    assert.ok(names.includes('deletedBy'), `${collection.slug} gains deletedBy`)
    const beforeChange = collection.hooks?.beforeChange ?? []
    assert.ok(beforeChange.includes(syncDeletedBy), `${collection.slug} must track the deleting actor`)
    assert.ok(beforeChange.includes(validateRestore), `${collection.slug} must validate restores`)
  }
  const fields = deletedAtFields()
  const by = fields.find((f) => 'name' in f && f.name === 'deletedBy') as { relationTo: string; access: { update: unknown } }
  assert.equal(by.relationTo, 'users')
  assert.equal((by.access.update as () => boolean)(), false, 'deletedBy is system-managed only')
})
