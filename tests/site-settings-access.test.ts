import assert from 'node:assert/strict'
import test from 'node:test'
import { SiteSettings } from '../src/globals/SiteSettings'

test('site settings reads require an active administrator session', async () => {
  const read = SiteSettings.access?.read
  assert.ok(read)
  const session = (role: string, expiresAt = new Date(Date.now() + 60_000).toISOString()) => ({
    id: 1,
    role,
    _sid: 'settings-session',
    sessions: [{ id: 'settings-session', expiresAt }],
  })
  const permitted = async (user: unknown) => read({ req: { user } } as never)

  assert.equal(await permitted(null), false, 'anonymous clients cannot read internal settings')
  assert.equal(await permitted(session('editor')), false, 'content editors do not administer global settings')
  assert.equal(await permitted(session('unexpected-role')), false)
  assert.equal(await permitted({ id: 1, role: 'admin' }), false, 'a role without a session is insufficient')
  assert.equal(await permitted(session('admin', new Date(Date.now() - 60_000).toISOString())), false)
  assert.equal(await permitted({ ...session('admin'), _sid: 'different-session' }), false)
  assert.equal(await permitted(session('admin')), true)
})
