import assert from 'node:assert/strict'
import test from 'node:test'
import { trashFieldAction, formatDeletedAt, restoreArchivedDocument } from '../src/admin/trash-control'

test('persisted archive documents restore through a server action despite their read-only form', () => {
  assert.equal(trashFieldAction({ isTrashed: true, role: 'admin', hasSavePermission: true, readOnly: true, lockedByOther: false }), 'restore')
})

test('restoration clears only deletion state and retains draft, published, and private states', async () => {
  for (const publicationStatus of ['draft', 'published', 'private']) {
    const doc = { id: 20, deletedAt: '2026-10-07T02:00:00.000Z', publicationStatus, _status: 'published' }
    const restored = await restoreArchivedDocument({ apiRoute: '/api', collectionSlug: 'lawsuits', id: 20 }, async (url, init) => {
      assert.equal(url, '/api/lawsuits/20?trash=true')
      assert.equal(init?.method, 'PATCH')
      assert.equal(init?.credentials, 'same-origin')
      assert.deepEqual(JSON.parse(String(init?.body)), { deletedAt: null })
      return new Response(JSON.stringify({ doc: { ...doc, ...JSON.parse(String(init?.body)) }, message: 'Updated successfully.' }), { status: 200 })
    })
    assert.equal(restored.publicationStatus, publicationStatus)
    assert.equal(restored._status, 'published')
    assert.equal(restored.deletedAt, null)
  }
})

test('restore failures preserve server validation errors rather than claiming success', async () => {
  await assert.rejects(restoreArchivedDocument({ apiRoute: '/api', collectionSlug: 'lawsuits', id: 20 }, async () => new Response(JSON.stringify({ errors: [{ message: '문서가 잠겨 있습니다.' }] }), { status: 409 })), /문서가 잠겨 있습니다/)
})

test('restoration rejects incomplete or still-deleted success responses', async () => {
  for (const body of [{}, { doc: { id: 20 } }, { doc: { id: 21, deletedAt: null } }, { doc: { id: 20, deletedAt: '2026-10-07T02:00:00.000Z' } }]) {
    await assert.rejects(restoreArchivedDocument({ apiRoute: '/api', collectionSlug: 'lawsuits', id: 20 }, async () => new Response(JSON.stringify(body), { status: 200 })), /복원 결과를 확인하지 못했습니다/)
  }
})

test('archive restore never overrides denied document access, editor roles, or another editor lock', () => {
  const allowed = { isTrashed: true, role: 'admin', hasSavePermission: true, readOnly: true, lockedByOther: false }
  assert.equal(trashFieldAction({ ...allowed, hasSavePermission: false }), 'readonly')
  assert.equal(trashFieldAction({ ...allowed, role: 'editor' }), 'readonly')
  assert.equal(trashFieldAction({ ...allowed, lockedByOther: true }), 'readonly')
  assert.equal(trashFieldAction({ ...allowed, isTrashed: false }), 'readonly')
  assert.equal(trashFieldAction({ ...allowed, isTrashed: false, readOnly: false }), 'edit')
})

test('deletion timestamps have locale-independent KST text, including UTC day rollover', () => {
  assert.equal(formatDeletedAt('2026-10-06T18:01:02.000Z'), '2026-10-07 03:01:02 KST')
  assert.equal(formatDeletedAt('bad date'), '삭제 시각 확인 불가')
})
